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
      if (stop.frame) files.push(stop.frame);
      const { params, time, slice, explode } = stop;
      for (const value of [time, slice, explode]) {
        if (value !== undefined) assert.ok(value >= 0 && value <= 1);
      }
      settings.add(JSON.stringify([params, time, slice, explode]));
    }
    assert.equal(settings.size, plate.stops.length);
  }
  for (const file of files) {
    assert.ok(credits.includes(file));
    const asset = file.startsWith("/photos/verified/") ? ".." + file : file;
    const data = readFileSync(new URL(asset, root));
    assert.equal(data[0], file.endsWith(".png") ? 137 : 255);
  }
});

test("diagram stops use controls available in the corresponding model", () => {
  const { labs } = JSON.parse(
    readFileSync(new URL("../src/lib/labs/content.json", import.meta.url), "utf8"),
  );
  // These scene-specific switches are driven by the diagram itself.
  const local = {
    rivers: { bendStep: [0, 1, 2] },
    "folds-faults": { erosionStep: [0, 1, 2] },
    aeolian: { shelter: [0, 1, 2] },
    "atmosphere-layers": { heightKm: [12, 35, 85] },
    "three-cell": { transect: [-1], focusCell: [0, 1, 2] },
  };
  for (const [slug, plate] of Object.entries(plates)) {
    const { controls } = labs.find((lab) => lab.slug === slug);
    for (const { params } of plate.stops) {
      for (const [key, value] of Object.entries(params)) {
        const label = slug + " " + key + " = " + value;
        const extra = controls.extra?.find((item) => item.key === key);
        if (extra?.options)
          assert.ok(
            extra.options.some((o) => o.value === value),
            label,
          );
        else if (extra) assert.ok(value >= extra.min && value <= extra.max, label);
        else if (controls.toggles?.some((item) => item.key === key))
          assert.ok([0, 1].includes(value), label);
        else assert.ok(local[slug]?.[key]?.includes(value), label);
      }
    }
  }
});

test("field photographs use reviewed local files and retain their source and license", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../public/photos/manifest.json", import.meta.url), "utf8"),
  );
  for (const plate of Object.values(plates)) {
    for (const stop of plate.stops) {
      if (!stop.frame?.startsWith("/photos/verified/")) continue;
      const photo = manifest.items.find(
        (item) => item.path === stop.frame && item.exists && !item.requiresReview,
      );
      assert.ok(photo, stop.frame);
      assert.ok(stop.frameSize?.every((n) => Number.isInteger(n) && n > 0));
      assert.ok(
        plate.credits.some(
          ([, url, , terms]) =>
            url === photo.sourceUrl && terms === photo.licenseUrl.replace(/^http:/, "https:"),
        ),
        stop.frame,
      );
    }
  }
});
