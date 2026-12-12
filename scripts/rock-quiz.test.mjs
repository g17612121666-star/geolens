import assert from "node:assert/strict";
import test from "node:test";
import { QUIZ_KINDS, quizRound } from "../src/lib/rock-quiz.ts";
import { MINERAL_BY_ID, ROCK_BY_ID } from "../src/lib/rocks.ts";

const rounds = Array.from({ length: 300 }, (_, i) => quizRound(i + 1));
const questions = rounds.flat();
const item = (c) => (c.type === "mineral" ? MINERAL_BY_ID[c.id] : ROCK_BY_ID[c.id]);

test("a round has six questions of different kinds, and the same seed gives the same round", () => {
  for (const round of rounds) {
    assert.equal(round.length, 6);
    assert.equal(new Set(round.map((q) => q.kind)).size, 6);
  }
  assert.deepEqual(quizRound(42), quizRound(42));
  assert.notDeepEqual(quizRound(1), quizRound(2));
});

test("every kind of question appears, and each question has distinct choices", () => {
  for (const kind of QUIZ_KINDS)
    assert.ok(
      questions.some((q) => q.kind === kind),
      kind,
    );
  for (const q of questions) {
    const keys = q.choices.map((c) => `${c.type}:${c.id}`);
    assert.equal(new Set(keys).size, keys.length, keys.join());
    assert.ok(q.answer >= 0 && q.answer < q.choices.length);
    for (const c of q.choices) if (c.type !== "family") assert.ok(item(c), c.id);
  }
});

test("only the marked answer is right", () => {
  for (const q of questions) {
    const right = q.choices[q.answer];
    const wrong = q.choices.filter((_, i) => i !== q.answer);
    switch (q.kind) {
      case "hardest":
        for (const w of wrong) assert.ok(item(right).hardness[0] > item(w).hardness[1]);
        break;
      case "streak":
        assert.equal(item(right).streak, q.subject);
        for (const w of wrong) assert.notEqual(item(w).streak, q.subject);
        break;
      case "special":
        assert.ok(item(right).special.includes(q.subject));
        for (const w of wrong) assert.ok(!item(w).special.includes(q.subject));
        break;
      case "fracture":
        assert.equal(item(right).cleavage, 0);
        for (const w of wrong) assert.ok(item(w).cleavage > 0);
        break;
      case "family":
        assert.equal(right.id, ROCK_BY_ID[q.subject].family);
        break;
      case "parent":
        assert.equal(right.id, ROCK_BY_ID[q.subject].parent);
        for (const w of wrong) assert.notEqual(item(w).family, "metamorphic");
        break;
      case "texture":
        assert.ok(item(right).textures.includes(q.subject));
        for (const w of wrong) assert.ok(!item(w).textures.includes(q.subject));
        break;
      case "mineral":
        assert.equal(right.type, "mineral");
        for (const w of wrong) assert.equal(w.type, "rock");
        break;
    }
  }
});

test("the right answer is spread across positions", () => {
  const counts = [0, 0, 0, 0];
  for (const q of questions) if (q.choices.length === 4) counts[q.answer]++;
  const total = counts.reduce((a, b) => a + b, 0);
  for (const n of counts) assert.ok(n > total * 0.15, counts.join());
});
