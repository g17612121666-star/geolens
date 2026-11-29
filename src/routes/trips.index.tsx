import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Search } from "lucide-react";
import { FIELD_TRIPS, readTripProgress, type TripProgress } from "@/lib/field-trips";
import { tripCard } from "@/lib/photo-cards";
import { headFor } from "@/lib/seo";
import { buildIndex, searchIndex, stemEs } from "@/lib/site-search";
import { CARD_SIZES, photoSrcSet } from "@/lib/responsive-image";
import { useT } from "@/lib/i18n";
import { useLocalTrips, useSpanishTrips } from "@/lib/field-trips-es";
import { usePhotoText } from "@/lib/photos-es";

export const Route = createFileRoute("/trips/")({
  component: TripsIndex,
  head: () =>
    headFor({
      title: "Field trips",
      description:
        "Guided field trips on a real map: fly to rifts, glaciers, rivers, coasts and deserts, see each place in a photograph and open the 3D lab that explains it.",
      path: "/trips",
    }),
});

// Every stop of every trip, searchable by its title, place, trip and facts.
const stopIndex = (trips: typeof FIELD_TRIPS, stemmer?: typeof stemEs) =>
  buildIndex(
    trips.flatMap((t) => t.stops.map((s, i) => ({ t, s, i }))),
    ({ t, s }) => [
      { text: s.title, weight: 6 },
      { text: s.place, weight: 4 },
      { text: t.title, weight: 3 },
      { text: s.fact, weight: 2 },
      { text: s.body, weight: 1 },
    ],
    stemmer,
  );
const STOP_INDEX = stopIndex(FIELD_TRIPS);

function TripsIndex() {
  const t = useT();
  const pt = usePhotoText();
  const local = useLocalTrips();
  const spanish = useSpanishTrips();
  const trips = useMemo(() => FIELD_TRIPS.map(local.trip), [local]);
  // Spanish readers search the Spanish trips.
  const index = useMemo(() => (spanish ? stopIndex(trips, stemEs) : STOP_INDEX), [spanish, trips]);
  const [q, setQ] = useState("");
  const [progress, setProgress] = useState<TripProgress>({});
  useEffect(() => setProgress(readTripProgress()), []);
  const needle = q.trim();
  // Search matches trips and individual stops, so "Everest" or "delta" finds the right stop.
  const hits = useMemo(() => (needle ? searchIndex(index, needle) : []), [needle, index]);
  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-24 pt-24">
      <div className="grid gap-5 border-b border-white/10 pb-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="font-display text-5xl md:text-6xl">{t("Field trips")}</h1>
        </div>
        <p className="self-end text-lg leading-8 text-mist">
          {t(
            "Each stop flies you to a real place, shows it in a photograph and explains what you see. Then open the 3D lab, already set up for that place, to see the process at work.",
          )}
        </p>
      </div>
      <label className="mt-8 flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4">
        <Search className="size-5 text-mist" aria-hidden="true" />
        <span className="sr-only">{t("Search field trips and stops")}</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(
            "Search trips and stops: a place, a landform or a word (e.g. delta, Iceland)",
          )}
          className="min-h-12 w-full bg-transparent text-chalk outline-none placeholder:text-mist/70"
        />
      </label>
      {needle && (
        <section className="mt-6" aria-live="polite">
          <p className="text-sm text-mist">
            {hits.length
              ? t("{count} matching stops", { count: hits.length })
              : t("No stops match that search.")}
          </p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">
            {hits.map(({ t: trip, s, i }) => (
              <li key={`${trip.slug}-${i}`}>
                <Link
                  to="/trips/$slug"
                  params={{ slug: trip.slug }}
                  search={{ stop: i + 1 }}
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-3 hover:border-glacier/50"
                >
                  <img
                    src={tripCard(s.photo)?.src}
                    srcSet={photoSrcSet(tripCard(s.photo)?.src)}
                    sizes="64px"
                    alt=""
                    className="size-16 shrink-0 rounded-lg object-cover"
                    loading="lazy"
                  />
                  <span>
                    <span className="block text-chalk">{s.title}</span>
                    <span className="block text-sm text-mist">
                      {t("{place} · {trip}, stop {n}", {
                        place: s.place,
                        trip: trip.title,
                        n: i + 1,
                      })}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {trips.map((trip) => {
          const p = progress[trip.slug],
            seen = Math.min(trip.stops.length, p?.seen ?? 0),
            cover = tripCard(trip.stops[0].photo);
          return (
            <article
              key={trip.slug}
              className="zoom-card flex flex-col overflow-hidden rounded-[10px] border border-white/10 bg-basalt"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={cover?.src}
                  srcSet={photoSrcSet(cover?.src)}
                  sizes={CARD_SIZES}
                  alt={pt.photo(cover?.alt ?? "")}
                  lang={pt.lang(cover?.alt ?? "")}
                  className="zoom-img size-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-mist">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-1 rounded-sm"
                    style={{ background: trip.color }}
                  />
                  {trip.kicker}
                  {p?.done && (
                    <span className="inline-flex items-center gap-1 text-glacier">
                      <span aria-hidden="true">·</span>
                      <Check className="size-3.5" aria-hidden="true" />
                      {t("Completed")}
                    </span>
                  )}
                </p>
                <h2 className="mt-1 font-display text-2xl text-chalk">{trip.title}</h2>
                <p className="mt-2 text-mist">{trip.summary}</p>
                <ul className="mt-3 space-y-1 text-sm text-mist">
                  {trip.stops.slice(0, 3).map((s) => (
                    <li key={s.title}>{`› ${s.title}`}</li>
                  ))}
                  <li className="text-mist">
                    {t("+ {count} more stops", { count: trip.stops.length - 3 })}
                  </li>
                </ul>
                <div className="mt-auto flex items-center gap-4 pt-5">
                  <span
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-label={t("{trip}: {seen} of {total} stops visited", {
                      trip: trip.title,
                      seen,
                      total: trip.stops.length,
                    })}
                    aria-valuemin={0}
                    aria-valuemax={trip.stops.length}
                    aria-valuenow={seen}
                  >
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${(100 * seen) / trip.stops.length}%`,
                        background: trip.color,
                      }}
                    />
                  </span>
                  <span className="text-sm text-mist">
                    {t("{count} stops", { count: trip.stops.length })}
                  </span>
                  <Link
                    to="/trips/$slug"
                    params={{ slug: trip.slug }}
                    search={seen > 0 && !p?.done ? { stop: seen } : {}}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-glacier px-4 font-semibold text-basalt"
                  >
                    {seen > 0 && !p?.done ? t("Continue") : t("Start")}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
