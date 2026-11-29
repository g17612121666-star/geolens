import { useCallback } from "react";
import type { CaseStudy } from "./cases";
import type { CaseSummary } from "./case-index";
import { useSpanishContent } from "./spanish-content";

/**
 * A case study's text in Spanish (src/lib/es/cases/<slug>.json). Coordinates, labs, the lab setup
 * and sources come from the English case; sources keep their own titles.
 */
export type CaseSpanish = {
  title: string;
  place: string;
  lede: string;
  body: string[];
  exam: { prompt: string; hint: string };
  /** The second place's name, for a two-place case. */
  also?: string;
  /** The outlined region's name. */
  area?: string;
};

type Loader = () => Promise<{ default: CaseSpanish }>;
const FILES = import.meta.glob<{ default: CaseSpanish }>("./es/cases/*.json");
const loadIndex = () =>
  import("virtual:case-index-es") as Promise<{
    default: Record<string, Pick<CaseSpanish, "title" | "place" | "lede">>;
  }>;

/** A case's Spanish text for Spanish readers, once loaded; otherwise null. */
export function useSpanishCase(slug: string): CaseSpanish | null {
  return useSpanishContent(FILES[`./es/cases/${slug}.json`] as Loader | undefined);
}

/** The case with its Spanish text in place. */
export function caseInSpanish(c: CaseStudy, es: CaseSpanish | null): CaseStudy {
  if (!es) return c;
  return {
    ...c,
    title: es.title,
    place: es.place,
    lede: es.lede,
    body: es.body,
    exam: es.exam,
    also: c.also && es.also ? { ...c.also, name: es.also } : c.also,
    area: c.area && es.area ? { ...c.area, name: es.area } : c.area,
  };
}

/** Every case's Spanish title, place and lede, by slug, for Spanish readers; otherwise null. */
export function useSpanishCaseIndex() {
  return useSpanishContent(loadIndex);
}

/** A case summary in the reader's language. */
export function useCaseSummary(): <
  T extends Pick<CaseSummary, "slug" | "title" | "place" | "lede">,
>(
  c: T,
) => T {
  const es = useSpanishCaseIndex();
  return useCallback(
    <T extends Pick<CaseSummary, "slug" | "title" | "place" | "lede">>(c: T): T => {
      const s = es?.[c.slug];
      return s ? { ...c, ...s } : c;
    },
    [es],
  );
}
