import { useCallback, useMemo } from "react";
import { ATLAS, type AtlasHit, type AtlasPlace } from "./atlas-data";
import { useSpanishContent } from "./spanish-content";

/**
 * An atlas place's name, capital and summary in Spanish (src/lib/es/atlas.json). Coordinates,
 * climate, tectonic setting, photos and labs come from the English place.
 */
export type AtlasSpanish = { name: string; capital: string; hook: string };

const load = () => import("./es/atlas.json") as Promise<{ default: Record<string, AtlasSpanish> }>;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ʻʼ'’]/g, "")
    .toLowerCase()
    .trim();

/** Places whose Spanish name or capital matches, scored like atlasSearch. */
export function spanishAtlasSearch(query: string, es: Record<string, AtlasSpanish>): AtlasHit[] {
  const q = fold(query);
  if (!q) return [];
  const hits: AtlasHit[] = [];
  for (const place of ATLAS) {
    const s = es[place.id];
    if (!s) continue;
    const name = fold(s.name);
    let best: AtlasHit | null = null;
    const consider = (score: number, match?: string) => {
      if (!best || score > best.score) best = { place, match, score };
    };
    if (name === q) consider(100);
    else if (name.startsWith(q)) consider(80);
    else if (name.split(/[\s–-]+/).some((w) => w.startsWith(q))) consider(60);
    if (s.capital !== "—") {
      const capital = fold(s.capital);
      if (capital === q) consider(90, s.capital);
      else if (capital.startsWith(q)) consider(70, s.capital);
      else if (q.length >= 3 && capital.split(/[\s–-]+/).some((w) => w.startsWith(q)))
        consider(50, s.capital);
    }
    if (best) hits.push(best);
  }
  return hits;
}

/** Atlas places in the reader's language, and their Spanish text once it has loaded. */
export function useLocalAtlas() {
  const es = useSpanishContent(load);
  const place = useCallback(
    <P extends AtlasPlace>(p: P): P => {
      const s = es?.[p.id];
      return s ? { ...p, ...s } : p;
    },
    [es],
  );
  return useMemo(() => ({ es, place }), [es, place]);
}
