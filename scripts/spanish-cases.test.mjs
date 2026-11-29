import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { CASES } from "../src/lib/cases.ts";

const dir = new URL("../src/lib/es/cases/", import.meta.url);
const spanish = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, dir), "utf8"))]),
);
const filled = (s, where) => assert.ok(typeof s === "string" && s.trim().length > 0, where);

test("every case study has a Spanish file that mirrors the English case", () => {
  assert.deepEqual(Object.keys(spanish).sort(), CASES.map((c) => c.slug).sort());
  for (const c of CASES) {
    const es = spanish[c.slug];
    for (const key of ["title", "place", "lede"]) filled(es[key], `${c.slug} ${key}`);
    assert.equal(es.body.length, c.body.length, `${c.slug}: paragraphs`);
    es.body.forEach((p, i) => filled(p, `${c.slug} paragraph ${i + 1}`));
    filled(es.exam.prompt, `${c.slug} exam`);
    filled(es.exam.hint, `${c.slug} hint`);
    assert.equal(Boolean(es.also), Boolean(c.also), `${c.slug}: second place`);
    assert.equal(Boolean(es.area), Boolean(c.area), `${c.slug}: outlined area`);
  }
});
