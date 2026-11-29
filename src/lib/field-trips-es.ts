import { useCallback, useMemo } from "react";
import type { FieldTrip, TripStop } from "./field-trips";
import { useSpanishContent } from "./spanish-content";

/**
 * A field trip's text in Spanish (src/lib/es/trips.json), in the same order as the English trip.
 * Coordinates, photographs, labs and the check question's answer come from the English trip.
 */
export type TripSpanish = {
  title: string;
  kicker: string;
  summary: string;
  stops: { title: string; place: string; fact: string; body: string; labLabel: string }[];
  check: { prompt: string; choices: string[]; why: string };
};

const load = () => import("./es/trips.json") as Promise<{ default: Record<string, TripSpanish> }>;

/** Every trip's Spanish text, for Spanish readers once it has loaded; otherwise null. */
export function useSpanishTrips(): Record<string, TripSpanish> | null {
  return useSpanishContent(load);
}

/** A stop with its Spanish text in place. */
export function stopInSpanish(stop: TripStop, es: TripSpanish["stops"][number] | undefined) {
  return es ? { ...stop, ...es } : stop;
}

/** A trip with its Spanish text in place. */
export function tripInSpanish(trip: FieldTrip, es: TripSpanish | undefined): FieldTrip {
  if (!es) return trip;
  return {
    ...trip,
    title: es.title,
    kicker: es.kicker,
    summary: es.summary,
    stops: trip.stops.map((stop, i) => stopInSpanish(stop, es.stops[i])),
    check: { ...trip.check, prompt: es.check.prompt, choices: es.check.choices, why: es.check.why },
  };
}

/** Trips and their stops in the reader's language. */
export function useLocalTrips() {
  const es = useSpanishTrips();
  const trip = useCallback((t: FieldTrip) => tripInSpanish(t, es?.[t.slug]), [es]);
  /** A stop of a trip, by the trip's slug and the stop's number counted from 1. */
  const stop = useCallback(
    <S extends TripStop>(s: S, slug: string, number: number): S =>
      ({ ...s, ...es?.[slug]?.stops[number - 1] }) as S,
    [es],
  );
  return useMemo(() => ({ trip, stop }), [trip, stop]);
}
