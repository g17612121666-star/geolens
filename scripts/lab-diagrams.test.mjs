import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const labs = readdirSync(new URL("../src/labs/", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "shared")
  .map((d) => d.name);

test("every lab has a labelled teaching diagram", () => {
  const missing = labs.filter(
    (slug) => !existsSync(new URL(`../src/components/diagrams/labs/${slug}.tsx`, import.meta.url)),
  );
  assert.deepEqual(missing, [], "draw a diagram in src/components/diagrams/labs/<slug>.tsx");
});

test("every diagram has a title and a caption, drawn through DiagramFigure", () => {
  for (const slug of labs) {
    const path = new URL(`../src/components/diagrams/labs/${slug}.tsx`, import.meta.url);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, "utf8");
    assert.match(
      text,
      /<DiagramFigure[\s\S]*?title=\{t\("/,
      `${slug}: DiagramFigure needs a title`,
    );
    assert.match(text, /caption=\{t\(/, `${slug}: DiagramFigure needs a caption`);
  }
});
