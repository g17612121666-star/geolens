import assert from "node:assert/strict";
import test from "node:test";
import {
  PARENT_ROCKS,
  ROCK_SHEET_QUESTIONS,
  SORT_ROCKS,
  metamorphicFrom,
} from "../src/lib/rocks-worksheet.ts";
import { ROCK_BY_ID } from "../src/lib/rocks.ts";

test("the rocks to sort exist and cover all three families", () => {
  for (const id of SORT_ROCKS) assert.ok(ROCK_BY_ID[id], id);
  const families = new Set(SORT_ROCKS.map((id) => ROCK_BY_ID[id].family));
  assert.deepEqual([...families].sort(), ["igneous", "metamorphic", "sedimentary"]);
  for (const f of families)
    assert.equal(SORT_ROCKS.filter((id) => ROCK_BY_ID[id].family === f).length, 3, f);
});

test("every parent rock has a metamorphic rock in the guide", () => {
  for (const id of PARENT_ROCKS) {
    assert.notEqual(ROCK_BY_ID[id].family, "metamorphic");
    const out = metamorphicFrom(id);
    assert.ok(out.length > 0, id);
    for (const r of out) assert.equal(ROCK_BY_ID[r].family, "metamorphic");
  }
  assert.deepEqual(metamorphicFrom("limestone"), ["marble"]);
  assert.deepEqual(metamorphicFrom("shale"), ["slate", "phyllite", "schist"]);
});

test("question answers are valid and spread across positions", () => {
  const seen = new Set();
  for (const q of ROCK_SHEET_QUESTIONS) {
    assert.ok(q.answer >= 0 && q.answer < q.choices.length, q.prompt);
    assert.equal(new Set(q.choices).size, q.choices.length);
    seen.add(q.answer);
  }
  assert.ok(seen.size >= 3);
});
