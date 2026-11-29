import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { LibreMap } from "@/components/map/libre-map";
import {
  dailyPhotoRounds,
  randomPhotoRounds,
  readDaily,
  recordDaily,
  roundScore,
  type PhotoRound,
} from "@/lib/daily";
import { tripPhoto } from "@/lib/trip-photos";
import { haversineKm } from "@/lib/geo";
import { headFor } from "@/lib/seo";
import { useToday } from "@/lib/use-today";
import { photoSrcSet } from "@/lib/responsive-image";
import { useT } from "@/lib/i18n";
import { useLocalTrips } from "@/lib/field-trips-es";

export const Route = createFileRoute("/practice/where")({
  component: WhereOnEarth,
  head: () =>
    headFor({
      title: "Where on Earth?",
      description:
        "Five real landscape photographs a day. Pin each one on the world map and score points for getting close.",
      path: "/practice/where",
    }),
});

const fmt = (n: number) => n.toLocaleString("en-US");

function WhereOnEarth() {
  const t = useT();
  const local = useLocalTrips();
  const day = useToday();
  const [daily, setDaily] = useState(true);
  const [rounds, setRounds] = useState<PhotoRound[]>(() => dailyPhotoRounds(day));
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState<[number, number] | null>(null);
  const [locked, setLocked] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  // Once mounted the local day is known; start that day's photos (before any guess is made).
  useEffect(() => {
    setDaily(true);
    setRounds(dailyPhotoRounds(day));
    setI(0);
    setScores([]);
    setGuess(null);
    setLocked(false);
  }, [day]);
  const [earlier, setEarlier] = useState<number | undefined>();
  useEffect(() => setEarlier(readDaily().days[day]?.where), [day]);
  // The rounds in the reader's language; the same objects between renders, for the map overlay.
  const shown = useMemo(() => rounds.map((x) => local.stop(x, x.trip, x.stop)), [rounds, local]);
  const done = i >= rounds.length,
    r = shown[Math.min(i, shown.length - 1)],
    photo = tripPhoto(r.photo),
    total = scores.reduce((a, b) => a + b, 0),
    km = guess ? haversineKm(guess[1], guess[0], r.lat, r.lon) : 0;
  useEffect(() => {
    if (done && daily) recordDaily("where", total, Math.round(total / 250) + 10, day);
  }, [done, daily, total, day]);
  const restart = () => {
    setDaily(false);
    setRounds(randomPhotoRounds());
    setI(0);
    setScores([]);
    setGuess(null);
    setLocked(false);
  };
  // Hide the answer's caption until the guess is locked: captions often name the place.
  const answerOverlay = useMemo(
    () =>
      locked && guess
        ? [
            {
              id: "where-line",
              color: "#f2b84b",
              width: 2,
              labels: false,
              data: {
                type: "FeatureCollection",
                features: [
                  {
                    type: "Feature",
                    properties: {},
                    geometry: { type: "LineString", coordinates: [guess, [r.lon, r.lat]] },
                  },
                ],
              },
            },
          ]
        : [],
    [locked, guess, r],
  );
  return (
    <main id="main" className="mx-auto max-w-[1440px] px-4 pb-16 pt-20 md:px-5">
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <Link to="/practice" className="text-sm text-mist hover:text-chalk">
          {t("← Practice")}
        </Link>
        <h1 className="font-display text-3xl text-chalk">{t("Where on Earth?")}</h1>
        <span className="text-sm text-mist">
          {done
            ? daily
              ? t("Today's photos")
              : t("Practice round")
            : t("Photo {n} of {total} · {points} points", {
                n: i + 1,
                total: rounds.length,
                points: fmt(total),
              })}
        </span>
      </div>
      {done ? (
        <section
          className="mx-auto mt-6 max-w-[760px] rounded-2xl border border-white/10 bg-white/[0.04] p-6"
          aria-live="polite"
        >
          <p className="section-label">{daily ? t("Today's score") : t("Practice score")}</p>
          <p className="mt-2 font-display text-5xl text-chalk">{`${fmt(total)} / 25,000`}</p>
          {daily && earlier != null && (
            <p className="mt-2 text-sm text-mist">
              {t("Only your first score each day counts toward points and your streak.")}
            </p>
          )}
          <ul className="mt-5 grid gap-3">
            {shown.map((x, k) => (
              <li key={x.title} className="flex items-center gap-3 border-t border-white/10 pt-3">
                <img
                  src={tripPhoto(x.photo)?.src}
                  srcSet={photoSrcSet(tripPhoto(x.photo)?.src)}
                  sizes="56px"
                  loading="lazy"
                  alt=""
                  className="size-14 rounded-lg object-cover"
                />
                <span className="flex-1">
                  <span className="block text-chalk">{x.place}</span>
                  <Link
                    to="/trips/$slug"
                    params={{ slug: x.trip }}
                    search={{ stop: x.stop }}
                    className="text-sm text-glacier hover:underline"
                  >
                    {t("See it on the field trip: {stop}", { stop: x.title })}
                  </Link>
                </span>
                <span className="text-sm text-mist">
                  {t("{points} pts", { points: fmt(scores[k] ?? 0) })}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={restart}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-glacier px-4 font-semibold text-basalt"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {t("Play five more (practice)")}
          </button>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[26rem_minmax(0,1fr)]">
          <section className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-basalt/90">
            {photo && (
              <img
                src={photo.src}
                srcSet={photoSrcSet(photo.src)}
                sizes="(min-width: 1024px) 50vw, 100vw"
                alt={t("A landscape photograph to locate")}
                className="aspect-[4/3] w-full object-cover"
              />
            )}
            <div className="flex flex-1 flex-col p-5" aria-live="polite">
              {locked ? (
                <>
                  <p className="font-display text-3xl text-chalk">
                    {t("{points} points", { points: fmt(roundScore(km)) })}
                  </p>
                  <p className="mt-1 text-mist">
                    {t("{km} km away. This is {place}.", {
                      km: fmt(Math.round(km)),
                      place: r.place,
                    })}
                  </p>
                  <p className="mt-3 font-semibold leading-6 text-chalk">{r.fact}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setI(i + 1);
                      setGuess(null);
                      setLocked(false);
                    }}
                    className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-glacier px-5 font-semibold text-basalt"
                    autoFocus
                  >
                    {i === rounds.length - 1 ? t("See my score") : t("Next photo")}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <p className="leading-7 text-mist">
                    {t(
                      "Look for clues: rock, ice, vegetation, coast or sky. Then click the map where you think the photo was taken.",
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={!guess}
                    onClick={() => {
                      setLocked(true);
                      setScores((s) => [...s, roundScore(km)]);
                    }}
                    className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-glacier px-5 font-semibold text-basalt disabled:opacity-40"
                  >
                    {guess ? t("Lock in my guess") : t("Click the map to guess")}
                  </button>
                </>
              )}
            </div>
          </section>
          <LibreMap
            center={[10, 20]}
            zoom={1.2}
            marker={guess}
            markerB={locked ? [r.lon, r.lat] : null}
            fitMarkers={locked}
            overlays={answerOverlay}
            onClick={(c) => !locked && setGuess([c.lon, c.lat])}
            inspectFeatures={false}
            label={t("World map: click to place your guess")}
            className="h-[52vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-trench lg:h-[calc(100vh-9rem)]"
          />
        </div>
      )}
    </main>
  );
}
