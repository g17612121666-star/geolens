import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { spanishGlossary } from "./vite-lab-content.mjs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const { labs } = read("../src/lib/labs/content.json");
const definitions = read("./glossary-definitions.json");

test("every glossary term has a Spanish name and definition", () => {
  const es = spanishGlossary(labs);
  const lower = new Set(Object.keys(es).map((t) => t.toLowerCase()));
  const missing = Object.keys(definitions).filter((t) => !lower.has(t.toLowerCase()));
  assert.deepEqual(missing, [], "add these to src/lib/es/glossary-extra.json");
  for (const [term, s] of Object.entries(es)) {
    assert.ok(s.term?.trim() && s.def?.trim(), term);
  }
});
