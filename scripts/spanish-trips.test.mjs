import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { FIELD_TRIPS } from "../src/lib/field-trips.ts";

const es = JSON.parse(readFileSync(new URL("../src/lib/es/trips.json", import.meta.url), "utf8"));
const filled = (s, where) => assert.ok(typeof s === "string" && s.trim().length > 0, where);

test("every field trip has Spanish that mirrors the English trip", () => {
  assert.deepEqual(Object.keys(es).sort(), FIELD_TRIPS.map((t) => t.slug).sort());
  for (const trip of FIELD_TRIPS) {
    const s = es[trip.slug];
    for (const key of ["title", "kicker", "summary"]) filled(s[key], `${trip.slug} ${key}`);
    assert.equal(s.stops.length, trip.stops.length, `${trip.slug}: stops`);
    s.stops.forEach((stop, i) => {
      for (const key of ["title", "place", "fact", "body", "labLabel"])
        filled(stop[key], `${trip.slug} stop ${i + 1} ${key}`);
    });
    // Same choices in the same order: the English answer index must still point at the right one.
    assert.equal(s.check.choices.length, trip.check.choices.length, `${trip.slug}: choices`);
    assert.equal(s.check.answer, undefined, `${trip.slug}: the answer comes from the English trip`);
    filled(s.check.prompt, `${trip.slug} check`);
    filled(s.check.why, `${trip.slug} why`);
  }
});
