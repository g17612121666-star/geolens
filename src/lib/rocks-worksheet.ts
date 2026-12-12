/**
 * The printable Rocks and minerals worksheet (/worksheet/rocks): which rocks students sort and
 * transform, and its multiple-choice questions. Rock answers come from src/lib/rocks.ts.
 */
import { msg } from "./i18n.ts";
import { ROCKS } from "./rocks.ts";

/** Rocks to sort into their families, in a mixed order. */
export const SORT_ROCKS = [
  "obsidian",
  "sandstone",
  "gneiss",
  "granite",
  "limestone",
  "slate",
  "basalt",
  "conglomerate",
  "marble",
];
/** Parent rocks whose metamorphic rock students name. */
export const PARENT_ROCKS = ["shale", "limestone", "sandstone", "granite"];

export const CHART_COLUMNS = [
  msg("Luster"),
  msg("Hardness"),
  msg("Streak"),
  msg("Cleavage or fracture"),
  msg("Other tests"),
  msg("Mineral name"),
];

/** Multiple-choice questions; `answer` is an index into `choices`. */
export const ROCK_SHEET_QUESTIONS: {
  prompt: string;
  choices: string[];
  answer: number;
  explain: string;
}[] = [
  {
    prompt: msg(
      "A mineral scratches glass, but it cannot scratch topaz. What is its hardness closest to?",
    ),
    choices: ["3", "5", "7", "9"],
    answer: 2,
    explain: msg(
      "Glass is about 5.5 and topaz is 8, so the mineral is between them. A hardness of 9 would scratch topaz.",
    ),
  },
  {
    prompt: msg("Why is streak more useful than color for identifying a mineral?"),
    choices: [
      msg("The powder's color stays the same even when the sample's color varies"),
      msg("The streak shows how hard the mineral is on the Mohs scale"),
      msg("Every mineral leaves a streak of a different color from all the others"),
      msg("The streak tells you which rock family the mineral came from"),
    ],
    answer: 0,
    explain: msg(
      "A trace of another element can change a mineral's color, but its powder keeps the same color. Many minerals share a white streak, so streak narrows the list rather than naming one mineral.",
    ),
  },
  {
    prompt: msg(
      "Granite has large, interlocking crystals. What does that tell you about how it formed?",
    ),
    choices: [
      msg("Lava cooled quickly at Earth's surface"),
      msg("Sediment was buried and pressed into layers"),
      msg("Heat and pressure lined up its minerals"),
      msg("Magma cooled slowly, deep underground"),
    ],
    answer: 3,
    explain: msg(
      "Slow cooling gives crystals time to grow large. Lava that cools quickly at the surface makes tiny crystals or glass.",
    ),
  },
  {
    prompt: msg("Which rock forms when heat and pressure change limestone?"),
    choices: [msg("Quartzite"), msg("Marble"), msg("Slate"), msg("Chert")],
    answer: 1,
    explain: msg(
      "The calcite in limestone recrystallizes into marble, which still fizzes in acid. Quartzite forms from sandstone, and slate from shale.",
    ),
  },
  {
    prompt: msg(
      "A rock is made of rounded pebbles held together by a natural cement. Which family is it in?",
    ),
    choices: [msg("Igneous"), msg("Metamorphic"), msg("Sedimentary")],
    answer: 2,
    explain: msg(
      "Rounded pebbles were worn smooth by moving water before they were buried and cemented. This rock is a conglomerate.",
    ),
  },
];

/** The metamorphic rocks a parent rock most often becomes, lowest grade first. */
export const metamorphicFrom = (parent: string) =>
  ROCKS.filter((r) => r.parent === parent).map((r) => r.id);
