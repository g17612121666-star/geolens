import { useMemo } from "react";
import {
  GRAIN_SIZES,
  IGNEOUS_CHART,
  MINERAL_GROUPS,
  MINERALS,
  ROCK_FAMILIES,
  ROCKS,
  SCRATCH_TOOLS,
  type Mineral,
  type MineralGroup,
  type Rock,
  type RockFamily,
} from "./rocks";
import { useSpanishContent } from "./spanish-content";

type MineralText = Pick<
  Mineral,
  | "name"
  | "luster"
  | "streakText"
  | "cleavageText"
  | "color"
  | "crystals"
  | "tellApart"
  | "uses"
  | "where"
  | "photoNote"
>;
type RockText = Pick<
  Rock,
  "name" | "kind" | "texture" | "minerals" | "forms" | "where" | "uses" | "photoNote"
>;

/**
 * The Rocks and minerals page's text in Spanish (src/lib/es/rocks.json): every mineral and rock by
 * id, and the page's lists in the same order as the English. Numbers, formulas, test results and
 * photos come from src/lib/rocks.ts.
 */
export type RocksSpanish = {
  groups: Record<MineralGroup, { name: string; note: string }>;
  minerals: Record<string, MineralText>;
  tools: string[];
  families: Record<RockFamily, { name: string; short: string; forms: string; clues: string }>;
  rocks: Record<string, RockText>;
  chart: {
    compositions: { name: string; note: string }[];
    rows: { texture: string; note: string }[];
  };
  grains: { name: string; size: string }[];
};

const load = () => import("./es/rocks.json") as Promise<{ default: RocksSpanish }>;

/** The page's minerals, rocks and charts in the reader's language. */
export function useLocalRocks() {
  const es = useSpanishContent(load);
  return useMemo(() => {
    if (!es)
      return {
        minerals: MINERALS,
        rocks: ROCKS,
        groups: MINERAL_GROUPS,
        families: ROCK_FAMILIES,
        tools: SCRATCH_TOOLS,
        chart: IGNEOUS_CHART,
        grains: GRAIN_SIZES,
        spanish: false,
      };
    return {
      minerals: MINERALS.map((m) => ({ ...m, ...es.minerals[m.id] })),
      rocks: ROCKS.map((r) => ({ ...r, ...es.rocks[r.id] })),
      groups: es.groups,
      families: es.families,
      tools: SCRATCH_TOOLS.map((tool, i) => ({ ...tool, name: es.tools[i] ?? tool.name })),
      chart: {
        compositions: IGNEOUS_CHART.compositions.map((c, i) => ({
          ...c,
          ...es.chart.compositions[i],
        })),
        rows: IGNEOUS_CHART.rows.map((r, i) => ({ ...r, ...es.chart.rows[i] })),
      },
      grains: GRAIN_SIZES.map((g, i) => ({ ...g, ...es.grains[i] })),
      spanish: true,
    };
  }, [es]);
}
