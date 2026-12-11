import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import {
  GRAIN_SIZES,
  IGNEOUS_CHART,
  METAMORPHIC_GRADE,
  MINERAL_BY_ID,
  MINERAL_GROUPS,
  MINERALS,
  MOHS_SCALE,
  ROCK_BY_ID,
  ROCK_FAMILIES,
  ROCK_LABS,
  ROCKS,
  hardnessBands,
  identify,
  scratch,
} from "../src/lib/rocks.ts";

const register = new Map(
  JSON.parse(readFileSync(new URL("./verified-photo-sources.json", import.meta.url), "utf8")).map(
    (p) => [p.id, p],
  ),
);
const labs = JSON.parse(
  readFileSync(new URL("../src/lib/labs/content.json", import.meta.url), "utf8"),
).labs.map((l) => l.slug);

test("mineral properties are in range", () => {
  assert.equal(new Set(MINERALS.map((m) => m.id)).size, MINERALS.length, "ids are unique");
  for (const m of MINERALS) {
    const [lo, hi] = m.hardness;
    assert.ok(lo >= 1 && hi <= 10 && lo <= hi, `${m.id} hardness`);
    assert.ok(m.density[0] > 1 && m.density[0] <= m.density[1] && m.density[1] < 25, m.id);
    assert.ok(Number.isInteger(m.cleavage) && m.cleavage >= 0 && m.cleavage <= 4, m.id);
    assert.ok(m.group in MINERAL_GROUPS, `${m.id} group`);
  }
});

test("the Mohs scale has its ten minerals, each at its own number", () => {
  assert.deepEqual(
    MOHS_SCALE.map((m) => m.id),
    [
      "talc",
      "gypsum",
      "calcite",
      "fluorite",
      "apatite",
      "orthoclase",
      "quartz",
      "topaz",
      "corundum",
      "diamond",
    ],
  );
  for (const m of MOHS_SCALE) assert.ok(m.hardness[0] <= m.mohs && m.mohs <= m.hardness[1], m.id);
});

test("the identifier finds every mineral from its own properties", () => {
  for (const m of MINERALS)
    for (const hardness of hardnessBands(m)) {
      const found = identify({
        metallic: m.metallic,
        hardness,
        streak: m.streak,
        cleavage: m.cleavage > 0,
        special: m.special[0],
      });
      assert.ok(found.includes(m), `${m.id} with hardness ${hardness}`);
    }
});

test("one classroom test can single out a mineral", () => {
  const ids = (filter) => identify(filter).map((m) => m.id);
  assert.deepEqual(ids({ special: "magnetic" }), ["magnetite"]);
  assert.deepEqual(ids({ special: "fizzes" }), ["calcite"]);
  assert.deepEqual(ids({ streak: "red-brown" }), ["hematite"]);
  assert.deepEqual(ids({ streak: "yellow" }), ["gold"]);
  assert.ok(ids({ metallic: false, hardness: "hard", cleavage: false }).includes("quartz"));
  assert.ok(!ids({ hardness: "soft" }).includes("quartz"));
});

test("hardness bands follow the fingernail (2.5) and glass (5.5)", () => {
  assert.deepEqual(hardnessBands({ hardness: [1, 1] }), ["soft"]);
  assert.deepEqual(hardnessBands({ hardness: [2, 2.5] }), ["soft", "medium"]);
  assert.deepEqual(hardnessBands({ hardness: [3, 3] }), ["medium"]);
  assert.deepEqual(hardnessBands({ hardness: [5, 6] }), ["medium", "hard"]);
  assert.deepEqual(hardnessBands({ hardness: [7, 7] }), ["hard"]);
  assert.equal(scratch(7, 6), "a");
  assert.equal(scratch(2.5, 3), "b");
  assert.equal(scratch(5.5, 5.5), "even");
});

test("rocks name real minerals, parents and families", () => {
  assert.equal(new Set(ROCKS.map((r) => r.id)).size, ROCKS.length, "ids are unique");
  for (const r of ROCKS) {
    assert.ok(r.family in ROCK_FAMILIES, r.id);
    for (const id of r.madeOf) assert.ok(MINERAL_BY_ID[id], `${r.id}: ${id}`);
    if (r.parent) {
      assert.equal(r.family, "metamorphic", `${r.id}: only metamorphic rocks have a parent`);
      assert.ok(ROCK_BY_ID[r.parent], `${r.id}: ${r.parent}`);
    }
  }
  for (const row of IGNEOUS_CHART.rows) {
    assert.equal(row.rocks.length, IGNEOUS_CHART.compositions.length, row.texture);
    for (const id of row.rocks.filter(Boolean)) assert.equal(ROCK_BY_ID[id]?.family, "igneous", id);
  }
  for (const g of GRAIN_SIZES)
    for (const id of g.rocks) assert.equal(ROCK_BY_ID[id]?.family, "sedimentary", id);
  for (const id of METAMORPHIC_GRADE) assert.ok(ROCK_BY_ID[id], id);
});

test("photos are verified, on disk, and say what they show", () => {
  for (const item of [...MINERALS, ...ROCKS]) {
    if (!item.photo) {
      assert.equal(item.photoNote, undefined, `${item.id}: a note without a photo`);
      continue;
    }
    assert.ok(register.has(item.photo), `${item.id}: ${item.photo} is not in the photo register`);
    assert.ok(existsSync(new URL(`../public/photos/verified/${item.photo}.jpg`, import.meta.url)));
    assert.ok(item.photoNote?.trim(), `${item.id}: say what the photo shows`);
  }
});

test("the page links to labs that exist", () => {
  for (const slug of ROCK_LABS) assert.ok(labs.includes(slug), slug);
});
