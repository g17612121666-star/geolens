import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// atlas-data.ts imports the lab catalog (build-time modules), so the place ids are read from its
// source rather than by importing it.
const source = readFileSync(new URL("../src/lib/atlas-data.ts", import.meta.url), "utf8");
const block = source.slice(source.indexOf("export const ATLAS: AtlasPlace[] = ["));
const places = [
  ...block
    .slice(0, block.indexOf("\n];"))
    .matchAll(/^ {4}id: "([^"]+)",\s*name: "[^"]+",[\s\S]*?capital: "([^"]*)"/gm),
].map((m) => ({ id: m[1], capital: m[2] }));
const es = JSON.parse(readFileSync(new URL("../src/lib/es/atlas.json", import.meta.url), "utf8"));

test("every atlas place has a Spanish name, capital and summary", () => {
  assert.ok(places.length > 150, "places read from atlas-data.ts");
  assert.deepEqual(Object.keys(es).sort(), places.map((p) => p.id).sort());
  for (const p of places) {
    const s = es[p.id];
    for (const key of ["name", "capital", "hook"])
      assert.ok(typeof s[key] === "string" && s[key].trim(), `${p.id} ${key}`);
    // A place without a capital keeps the dash, so pages still read it as "no capital".
    assert.equal(s.capital === "—", p.capital === "—", `${p.id} capital`);
  }
});
