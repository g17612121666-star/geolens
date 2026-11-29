import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { VERIFIED_PHOTOS } from "../src/lib/verified-photos.ts";
import * as assigned from "../src/lib/photo-assign.ts";
import * as galleries from "../src/lib/media-galleries.ts";

const ES = JSON.parse(readFileSync(new URL("../src/lib/es/photos.json", import.meta.url), "utf8"));

/** Every alt text and caption a page can show: the photo register, assignments and galleries. */
function photoTexts() {
  const texts = new Set();
  const add = (...list) => {
    for (const text of list) if (typeof text === "string" && text.trim()) texts.add(text);
  };
  for (const photo of Object.values(VERIFIED_PHOTOS)) add(photo.alt, photo.caption);
  const walk = (value, depth = 0) => {
    if (!value || depth > 5) return;
    if (Array.isArray(value)) return value.forEach((v) => walk(v, depth + 1));
    if (typeof value !== "object") return;
    if (typeof value.src === "string") return add(value.alt, value.caption);
    Object.values(value).forEach((v) => walk(v, depth + 1));
  };
  for (const module of [assigned, galleries]) Object.values(module).forEach((v) => walk(v));
  return texts;
}

test("every photo's alt text and caption has Spanish (src/lib/es/photos.json)", () => {
  const texts = photoTexts();
  assert.ok(texts.size > 1000, `only ${texts.size} photo texts found`);
  const missing = [...texts].filter((text) => !ES[text]?.trim());
  assert.deepEqual(missing, [], "add Spanish for these photo texts");
});

test("the Spanish photo file holds no text that no photo uses any more", () => {
  const texts = photoTexts();
  assert.deepEqual(
    Object.keys(ES).filter((text) => !texts.has(text)),
    [],
    "remove these entries, or update them to the photo's new English",
  );
});
