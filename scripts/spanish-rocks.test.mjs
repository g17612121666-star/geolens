import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  GRAIN_SIZES,
  IGNEOUS_CHART,
  MINERAL_GROUPS,
  MINERALS,
  ROCK_FAMILIES,
  ROCKS,
  SCRATCH_TOOLS,
} from "../src/lib/rocks.ts";

const es = JSON.parse(readFileSync(new URL("../src/lib/es/rocks.json", import.meta.url), "utf8"));
const filled = (s, where) => assert.ok(typeof s === "string" && s.trim().length > 0, where);
const MINERAL_TEXT = [
  "name",
  "luster",
  "streakText",
  "cleavageText",
  "color",
  "crystals",
  "tellApart",
  "uses",
  "where",
];
const ROCK_TEXT = ["name", "kind", "texture", "minerals", "forms", "where", "uses"];

/** Spanish for each text field the English entry has, and no field the English lacks. */
function mirrors(english, spanish, fields, where) {
  assert.ok(spanish, `${where}: no Spanish`);
  for (const key of fields) filled(spanish[key], `${where} ${key}`);
  if (english.photoNote) filled(spanish.photoNote, `${where} photoNote`);
  else assert.equal(spanish.photoNote, undefined, `${where}: the English shows no photo note`);
  const extra = Object.keys(spanish).filter((k) => ![...fields, "photoNote"].includes(k));
  assert.deepEqual(extra, [], `${where}: numbers, codes and photos come from src/lib/rocks.ts`);
}

test("every mineral and rock on the Rocks and minerals page has Spanish", () => {
  assert.deepEqual(Object.keys(es.minerals).sort(), MINERALS.map((m) => m.id).sort());
  assert.deepEqual(Object.keys(es.rocks).sort(), ROCKS.map((r) => r.id).sort());
  for (const m of MINERALS) mirrors(m, es.minerals[m.id], MINERAL_TEXT, m.id);
  for (const r of ROCKS) mirrors(r, es.rocks[r.id], ROCK_TEXT, r.id);
});

test("the page's groups, families, tools and charts have Spanish in the English order", () => {
  assert.deepEqual(Object.keys(es.groups).sort(), Object.keys(MINERAL_GROUPS).sort());
  for (const g of Object.values(es.groups)) {
    filled(g.name, "group");
    filled(g.note, g.name);
  }
  assert.deepEqual(Object.keys(es.families).sort(), Object.keys(ROCK_FAMILIES).sort());
  for (const [k, f] of Object.entries(es.families))
    for (const key of ["name", "short", "forms", "clues"]) filled(f[key], `${k} ${key}`);
  assert.equal(es.tools.length, SCRATCH_TOOLS.length);
  es.tools.forEach((name, i) => filled(name, `tool ${i + 1}`));
  assert.equal(es.chart.compositions.length, IGNEOUS_CHART.compositions.length);
  assert.equal(es.chart.rows.length, IGNEOUS_CHART.rows.length);
  assert.equal(es.grains.length, GRAIN_SIZES.length);
  for (const c of es.chart.compositions) {
    filled(c.name, "composition");
    filled(c.note, c.name);
  }
  for (const r of es.chart.rows) {
    filled(r.texture, "texture");
    filled(r.note, r.texture);
  }
  for (const g of es.grains) {
    filled(g.name, "grain");
    filled(g.size, g.name);
  }
});
