import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { placeOfTheDay, readDaily, streak } from "@/lib/daily";
import { FIELD_TRIPS, readTripProgress } from "@/lib/field-trips";
import { tripCard } from "@/lib/photo-cards";
import { photoSrcSet } from "@/lib/responsive-image";
import { useToday } from "@/lib/use-today";
import { useLang, useT } from "@/lib/i18n";
import { useLocalTrips } from "@/lib/field-trips-es";
import { usePhotoText } from "@/lib/photos-es";

const DATE = (lang: "en" | "es") =>
  new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
const link =
  "text-glacier underline decoration-glacier/40 underline-offset-4 hover:decoration-glacier";
const card =
  "zoom-card group block overflow-hidden rounded-[18px] border border-white/10 bg-basalt";

/** Today's place, the next field trip and the daily practice, as three photo-led cards. */
export function TodayCards() {
  const t = useT();
  const pt = usePhotoText();
  const local = useLocalTrips();
  const lang = useLang();
  const day = useToday();
  const [s, setS] = useState({
    streak: 0,
    quiz: false,
    where: false,
    next: FIELD_TRIPS[0].slug,
    nextStop: 1,
  });
  useEffect(() => {
    const d = readDaily(),
      trips = readTripProgress(),
      open = FIELD_TRIPS.find((t) => !trips[t.slug]?.done) ?? FIELD_TRIPS[0];
    setS({
      streak: streak(d),
      quiz: d.days[day]?.quiz != null,
      where: d.days[day]?.where != null,
      next: open.slug,
      nextStop: Math.max(1, trips[open.slug]?.seen ?? 1),
    });
  }, [day]);
  const today = placeOfTheDay(day),
    place = local.stop(today, today.trip, today.stop),
    placePhoto = tripCard(place.photo),
    trip = local.trip(FIELD_TRIPS.find((x) => x.slug === s.next) ?? FIELD_TRIPS[0]),
    tripPhoto = tripCard(trip.stops[Math.min(s.nextStop, trip.stops.length) - 1].photo);
  const photo = (p: { src: string; alt: string } | undefined) =>
    p && (
      <span className="block overflow-hidden bg-trench">
        <img
          src={p.src}
          srcSet={photoSrcSet(p.src)}
          sizes="(min-width: 1280px) 400px, (min-width: 768px) 32vw, 100vw"
          loading="lazy"
          decoding="async"
          alt={pt.photo(p.alt)}
          lang={pt.lang(p.alt)}
          className="zoom-img aspect-[3/2] w-full object-cover"
        />
      </span>
    );
  return (
    <section
      aria-labelledby="today-heading"
      className="reveal mx-auto max-w-[1280px] px-5 pt-20 md:pt-28"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="today-heading" className="font-display text-3xl text-chalk md:text-[2.5rem]">
          {t("Today")}
        </h2>
        <p className="text-sm text-mist">
          {DATE(lang).format(new Date(`${day}T12:00:00Z`))}
          {s.streak > 0 && (
            <span className="text-sandstone">
              {t(" · {count}-day streak", { count: s.streak })}
            </span>
          )}
        </p>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <Link
          to="/trips/$slug"
          params={{ slug: place.trip }}
          search={{ stop: place.stop }}
          className={card}
        >
          {photo(placePhoto)}
          <span className="block p-5 md:p-6">
            <span className="block text-sm text-mist">{t("Place of the day")}</span>
            <span className="mt-1 block font-display text-2xl leading-snug text-chalk">
              {place.title}
            </span>
            <span className="mt-1 block text-sm leading-6 text-mist">{place.place}</span>
          </span>
        </Link>
        <Link
          to="/trips/$slug"
          params={{ slug: trip.slug }}
          search={{ stop: s.nextStop }}
          className={card}
        >
          {photo(tripPhoto)}
          <span className="block p-5 md:p-6">
            <span className="block text-sm text-mist">
              {s.nextStop > 1
                ? t("Field trip · continue at stop {stop} of {total}", {
                    stop: s.nextStop,
                    total: trip.stops.length,
                  })
                : t("Field trip · {count} stops", { count: trip.stops.length })}
            </span>
            <span className="mt-1 block font-display text-2xl leading-snug text-chalk">
              {trip.title}
            </span>
            <span className="mt-1 line-clamp-2 text-sm leading-6 text-mist">{trip.summary}</span>
          </span>
        </Link>
        <div className="ink-band flex flex-col rounded-[18px] p-6 md:p-7">
          <p className="text-sm text-mist">{t("Daily practice")}</p>
          <div className="mt-4 divide-y divide-white/10 border-y border-white/10">
            <Link to="/practice/daily" className="group block py-4">
              <span className="block font-display text-2xl text-chalk underline-offset-4 group-hover:underline">
                {t("Daily 5")}
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-mist">
                {s.quiz ? t("Done today") : t("Five questions from across the labs, new each day")}
              </span>
            </Link>
            <Link to="/practice/where" className="group block py-4">
              <span className="block font-display text-2xl text-chalk underline-offset-4 group-hover:underline">
                {t("Where on Earth?")}
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-mist">
                {s.where ? t("Done today") : t("Find five landscape photographs on a world map")}
              </span>
            </Link>
            <Link to="/practice/landforms" className="group block py-4">
              <span className="block font-display text-2xl text-chalk underline-offset-4 group-hover:underline">
                {t("World landforms")}
              </span>
              <span className="mt-0.5 block text-sm leading-6 text-mist">
                {t("Mountain ranges, deserts, rivers and ocean features on the map")}
              </span>
            </Link>
          </div>
          <p className="mt-auto pt-6 text-sm">
            <Link to="/practice" className={link}>
              {t("All practice")}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
