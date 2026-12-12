/**
 * The practice quiz on the Rocks and minerals page (/rocks): short rounds of questions built from
 * the minerals and rocks in src/lib/rocks.ts, so every answer follows the page's own data. A round
 * is fixed by its seed, so the server and the browser draw the same first round.
 */
import {
  MINERALS,
  ROCKS,
  type Mineral,
  type Rock,
  type RockFamily,
  type RockTexture,
  type Special,
  type Streak,
} from "./rocks.ts";

export type QuizKind =
  | "hardest"
  | "streak"
  | "special"
  | "fracture"
  | "family"
  | "parent"
  | "texture"
  | "mineral";

export type QuizChoice =
  | { type: "mineral"; id: string }
  | { type: "rock"; id: string }
  | { type: "family"; id: RockFamily };

export type QuizQuestion = {
  kind: QuizKind;
  /** What the prompt names: a streak color, a special property, a texture or a rock id. */
  subject?: string;
  choices: QuizChoice[];
  /** Index of the correct choice. */
  answer: number;
};

export const QUIZ_KINDS: QuizKind[] = [
  "hardest",
  "streak",
  "special",
  "fracture",
  "family",
  "parent",
  "texture",
  "mineral",
];

/** Special properties the quiz asks about: each is a clear giveaway in class. */
export const QUIZ_SPECIALS: Special[] = ["fizzes", "magnetic", "sheets", "soapy", "marks", "glows"];
/** Streaks the quiz asks about (white is too common to pick one mineral out). */
export const QUIZ_STREAKS: Streak[] = ["dark", "red-brown", "yellow"];
export const QUIZ_TEXTURES: RockTexture[] = ["glassy", "holes", "shells", "foliated", "pieces"];

/** A small, fast seeded random number generator (mulberry32), returning values in [0, 1). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;

const pick = <T>(rand: Rand, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

function shuffle<T>(rand: Rand, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Puts the correct choice among the wrong ones at a random place. */
function place(rand: Rand, right: QuizChoice, wrong: QuizChoice[]) {
  const choices = shuffle(rand, [right, ...wrong]);
  return { choices, answer: choices.indexOf(right) };
}

const mineral = (m: Mineral): QuizChoice => ({ type: "mineral", id: m.id });
const rock = (r: Rock): QuizChoice => ({ type: "rock", id: r.id });

/** Three wrong choices, or null when the pool is too small. */
function three<T>(rand: Rand, pool: T[]) {
  return pool.length < 3 ? null : shuffle(rand, pool).slice(0, 3);
}

function build(kind: QuizKind, rand: Rand): QuizQuestion | null {
  switch (kind) {
    case "hardest": {
      // The answer must be harder than every wrong choice at both ends of their ranges.
      const right = pick(
        rand,
        MINERALS.filter((m) => m.hardness[0] >= 3),
      );
      const wrong = three(
        rand,
        MINERALS.filter((m) => m.hardness[1] < right.hardness[0]),
      );
      return wrong && { kind, ...place(rand, mineral(right), wrong.map(mineral)) };
    }
    case "streak": {
      const streak = pick(rand, QUIZ_STREAKS);
      const right = pick(
        rand,
        MINERALS.filter((m) => m.streak === streak),
      );
      // Wrong choices look alike where possible: metallic minerals for a metallic answer.
      const others = MINERALS.filter((m) => m.streak !== streak);
      const alike = others.filter((m) => m.metallic === right.metallic);
      const wrong = three(rand, alike.length >= 3 ? alike : others);
      return wrong && { kind, subject: streak, ...place(rand, mineral(right), wrong.map(mineral)) };
    }
    case "special": {
      const special = pick(rand, QUIZ_SPECIALS);
      const right = pick(
        rand,
        MINERALS.filter((m) => m.special.includes(special)),
      );
      const wrong = three(
        rand,
        MINERALS.filter((m) => !m.special.includes(special)),
      );
      return (
        wrong && { kind, subject: special, ...place(rand, mineral(right), wrong.map(mineral)) }
      );
    }
    case "fracture": {
      // One mineral that fractures among three that cleave.
      const right = pick(
        rand,
        MINERALS.filter((m) => m.cleavage === 0),
      );
      const wrong = three(
        rand,
        MINERALS.filter((m) => m.cleavage > 0),
      );
      return wrong && { kind, ...place(rand, mineral(right), wrong.map(mineral)) };
    }
    case "family": {
      const r = pick(rand, ROCKS);
      const families: RockFamily[] = ["igneous", "sedimentary", "metamorphic"];
      const choices = families.map((id): QuizChoice => ({ type: "family", id }));
      return { kind, subject: r.id, choices, answer: families.indexOf(r.family) };
    }
    case "parent": {
      const r = pick(
        rand,
        ROCKS.filter((x) => x.parent),
      );
      const parent = ROCKS.find((x) => x.id === r.parent);
      if (!parent) return null;
      // Wrong choices are other rocks that are not metamorphic, so each could be a parent rock.
      const wrong = three(
        rand,
        ROCKS.filter((x) => x.family !== "metamorphic" && x.id !== parent.id),
      );
      return wrong && { kind, subject: r.id, ...place(rand, rock(parent), wrong.map(rock)) };
    }
    case "texture": {
      const texture = pick(rand, QUIZ_TEXTURES);
      const right = pick(
        rand,
        ROCKS.filter((r) => r.textures.includes(texture)),
      );
      const wrong = three(
        rand,
        ROCKS.filter((r) => !r.textures.includes(texture)),
      );
      return wrong && { kind, subject: texture, ...place(rand, rock(right), wrong.map(rock)) };
    }
    case "mineral": {
      const right = pick(rand, MINERALS);
      const wrong = three(rand, ROCKS);
      return wrong && { kind, ...place(rand, mineral(right), wrong.map(rock)) };
    }
  }
}

/** One round: `count` questions of different kinds, in a random order fixed by the seed. */
export function quizRound(seed: number, count = 6): QuizQuestion[] {
  const rand = seeded(seed);
  const out: QuizQuestion[] = [];
  for (const kind of shuffle(rand, QUIZ_KINDS)) {
    if (out.length === count) break;
    const q = build(kind, rand);
    if (q) out.push(q);
  }
  return out;
}
