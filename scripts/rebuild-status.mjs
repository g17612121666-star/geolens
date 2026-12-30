import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const labs = JSON.parse(readFileSync("src/lib/labs/content.json")).labs.map((l) => l.slug);
const previous =
  "glaciers river-capture rain-shadow mass-movement karst tsunami storm-surge coasts river-deposition soil-erosion hydrograph river-hydrology soil-catena periglacial hotspots aeolian landform-types soil-profile isostasy seafloor-spreading thermal-circulation wind fronts cyclone-anticyclone tropical-cyclone".split(
    " ",
  );
const queue = [
  "volcanoes earthquakes plate-boundaries folds-faults wilson-cycle",
  "water-cycle groundwater ocean-currents thermohaline enso",
  "continental-drift earth-interior rock-cycle weathering geologic-time",
  "atmosphere-layers energy-budget three-cell climate-types carbon-cycle",
  "seasons rotation solar-altitude sun-earth tides",
  "moon-phases eclipses solar-system universe-scale",
  "contours graticule map-projections grid-references",
  "drainage-basin rivers river-erosion soil-texture",
].flatMap((s) => s.split(" "));
assert.deepEqual([...previous, ...queue].sort(), [...labs].sort());
const polish =
  "enso thermohaline continental-drift ocean-currents water-cycle groundwater volcanoes earthquakes plate-boundaries folds-faults wilson-cycle".split(
    " ",
  );
assert.deepEqual([...polish].sort(), queue.slice(0, 11).sort());
const path = "docs/rebuild-progress.md";
if (!existsSync(path)) {
  console.log(
    "# GeoLens · 续作记录\n\n基线 7c6bf93，工作分支 labs/rebuild-remaining。保留前五批 25 项。先完成本轮 11 项精修，然后继续剩余 26 项重建，再逐项检查全部 62 个实验的专业教学图与控件联动。\n\n运行 node scripts/rebuild-status.mjs 查看下一项。每项在下方标记 [x] 前记录新场景、关键参数截图路径、科学验证及遗留问题。旧版可用 git show 7c6bf93:public/labs/thumbs/实验名.webp 恢复。保留双语、比例、移动端和无障碍操作。教学图需来源、授权、署名和内容匹配，禁用自绘图代替。逐站实测参数、时间、复位、切换、移动端及图片加载。\n",
  );
  for (const [heading, list] of [
    ["精修", polish],
    ["全新建模", queue],
    ["教学图与联动验收", labs],
  ]) {
    console.log("## " + heading + "\n");
    for (const slug of list) console.log("- [ ] " + slug);
    console.log("");
  }
} else {
  const sections = readFileSync(path, "utf8").split(/^## /m).slice(1);
  assert.equal(sections.length, 3);
  const next = sections.map((s, i) => {
    const rows = [...s.matchAll(/^- \[([ x])\] ([\w-]+)\b/gm)];
    assert.deepEqual(
      rows.map((r) => r[2]),
      [polish, queue, labs][i],
    );
    const todo = rows.filter((r) => r[1] === " ");
    console.log(s.split("\n")[0], rows.length - todo.length, "/", rows.length);
    return todo[0]?.[2];
  });
  console.log("Next", next.find(Boolean) || "final QA");
}
