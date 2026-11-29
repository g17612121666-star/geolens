import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, FlaskConical, Timer } from "lucide-react";
import { LibreMap } from "@/components/map/libre-map";
import { haversineKm } from "@/lib/geo";
import {
  KIND_LABEL,
  WORLD_FEATURES,
  type FeatureKind,
  type WorldFeature,
} from "@/lib/world-features";
import { headFor } from "@/lib/seo";
import { msg, useT } from "@/lib/i18n";

export const Route = createFileRoute("/practice/landforms")({
  component: LandformsPractice,
  head: () =>
    headFor({
      title: "World landforms practice",
      description:
        "Learn where the world's great mountain ranges, deserts, rivers, lakes, ice sheets and ocean features are, then test yourself on the map.",
      path: "/practice/landforms",
    }),
});

type Mode = "study" | "quiz" | "speed";
const KINDS = Object.keys(KIND_LABEL) as FeatureKind[];
const LEVELS = [msg("Easy"), msg("Medium"), msg("Hard")];
/** Fisher–Yates: every order equally likely (sorting by a random comparison is biased). */
function shuffle<T>(a: T[]) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function LandformsPractice() {
  const t = useT();
  const [mode, setMode] = useState<Mode>("study");
  const [kinds, setKinds] = useState<FeatureKind[]>(KINDS);
  const [maxLevel, setMaxLevel] = useState(3);
  const pool = useMemo(
    () => WORLD_FEATURES.filter((f) => kinds.includes(f.kind) && f.level <= maxLevel),
    [kinds, maxLevel],
  );
  return (
    <main id="main" className="mx-auto max-w-[1440px] px-4 pb-16 pt-20 md:px-5">
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <Link to="/practice" className="text-sm text-mist hover:text-chalk">
          {t("← Practice")}
        </Link>
        <h1 className="font-display text-3xl text-chalk">{t("World landforms")}</h1>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label={t("Mode")}>
        {(
          [
            ["study", msg("Study")],
            ["quiz", msg("Quiz")],
            ["speed", msg("Speed round")],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`min-h-10 rounded-full border px-4 text-sm ${
              mode === m ? "border-glacier bg-glacier text-basalt" : "border-white/15 text-chalk"
            }`}
          >
            {t(label)}
          </button>
        ))}
        <span className="mx-2 h-6 w-px bg-white/15" aria-hidden="true" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Feature types")}>
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kinds.includes(k)}
              onClick={() =>
                setKinds((ks) =>
                  ks.includes(k) ? (ks.length > 1 ? ks.filter((x) => x !== k) : ks) : [...ks, k],
                )
              }
              className={`min-h-9 rounded-full border px-3 text-xs ${
                kinds.includes(k)
                  ? "border-glacier/50 bg-glacier/12 text-glacier"
                  : "border-white/12 text-mist"
              }`}
            >
              {t(KIND_LABEL[k])}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-sm text-mist">
          {t("Difficulty")}
          <select
            value={maxLevel}
            onChange={(e) => setMaxLevel(Number(e.target.value))}
            className="min-h-9 rounded-lg border border-white/15 bg-basalt px-2 text-chalk"
          >
            {LEVELS.map((l, i) => (
              <option key={l} value={i + 1}>
                {t(l)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {mode === "study" ? (
        <Study pool={pool} />
      ) : (
        <Quiz key={`${mode}-${pool.length}-${maxLevel}`} pool={pool} speed={mode === "speed"} />
      )}
    </main>
  );
}

const ring = (f: WorldFeature, color: string) => ({
  id: `feature-${color.slice(1)}`,
  color: color,
  circle: true,
  data: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { name: f.name },
        geometry: { type: "Point", coordinates: [f.lon, f.lat] },
      },
    ],
  },
});

function Study({ pool }: { pool: WorldFeature[] }) {
  const t = useT();
  const [sel, setSel] = useState<WorldFeature | null>(null);
  const overlays = useMemo(
    () => [
      {
        id: "study-all",
        color: "#7fc4e0",
        circle: true,
        data: {
          type: "FeatureCollection",
          features: pool.map((f) => ({
            type: "Feature",
            properties: { name: t(f.name) },
            geometry: { type: "Point", coordinates: [f.lon, f.lat] },
          })),
        },
      },
    ],
    [pool, t],
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section className="max-h-[calc(100vh-13rem)] overflow-y-auto rounded-2xl border border-white/10 bg-basalt/90 p-3">
        {sel && (
          <div
            className="mb-3 rounded-xl border border-glacier/40 bg-glacier/10 p-4"
            aria-live="polite"
          >
            <p className="text-xs text-mist">{t(KIND_LABEL[sel.kind])}</p>
            <h2 className="font-display text-2xl text-chalk">{t(sel.name)}</h2>
            <p className="mt-2 leading-6 text-mist">{t(sel.note)}</p>
            {sel.lab && (
              <a
                href={`/lab/${sel.lab}`}
                className="mt-3 inline-flex items-center gap-2 text-sm text-glacier hover:underline"
              >
                <FlaskConical className="size-4" aria-hidden="true" />
                {t("Open the related lab")}
              </a>
            )}
          </div>
        )}
        {KINDS.filter((k) => pool.some((f) => f.kind === k)).map((k) => (
          <div key={k} className="mb-3">
            <p className="section-label px-2 pb-1">{t(KIND_LABEL[k])}</p>
            <ul>
              {pool
                .filter((f) => f.kind === k)
                .map((f) => (
                  <li key={f.name}>
                    <button
                      type="button"
                      onClick={() => setSel(f)}
                      aria-pressed={sel?.name === f.name}
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-sm ${
                        sel?.name === f.name
                          ? "bg-white/10 text-chalk"
                          : "text-mist hover:text-chalk"
                      }`}
                    >
                      {t(f.name)}
                      <span className="text-mist">{` · ${t(f.region)}`}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>
      <LibreMap
        center={sel ? [sel.lon, sel.lat] : [15, 20]}
        zoom={sel ? 3.2 : 1.2}
        overlays={sel ? [...overlays, ring({ ...sel, name: t(sel.name) }, "#f2b84b")] : overlays}
        baseMap="relief"
        inspectFeatures={false}
        label={t("World map of physical features")}
        className="h-[52vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-trench lg:h-[calc(100vh-13rem)]"
      />
    </div>
  );
}

function Quiz({ pool, speed }: { pool: WorldFeature[]; speed: boolean }) {
  const t = useT();
  const [order, setOrder] = useState(() => shuffle(pool).slice(0, speed ? pool.length : 10));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [guess, setGuess] = useState<[number, number] | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const timeUp = speed && timeLeft <= 0;
  const done = i >= order.length || timeUp,
    f = order[Math.min(i, order.length - 1)];
  useEffect(() => {
    if (!speed || done) return;
    const id = window.setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearInterval(id);
  }, [speed, done]);
  const km = guess && f ? haversineKm(guess[1], guess[0], f.lat, f.lon) : 0,
    ok = guess != null && km <= f.radius;
  // In a speed round a click is checked at once and the next feature follows automatically.
  const answer = (c: [number, number]) => {
    if (guess || done) return;
    setGuess(c);
    const hit = haversineKm(c[1], c[0], f.lat, f.lon) <= f.radius;
    if (hit) setRight((r) => r + 1);
    if (speed) window.setTimeout(() => (setGuess(null), setI((x) => x + 1)), hit ? 500 : 1200);
  };
  const restart = () => {
    setOrder(shuffle(pool).slice(0, speed ? pool.length : 10));
    setI(0);
    setRight(0);
    setGuess(null);
    setTimeLeft(60);
  };
  if (!pool.length) return <p className="text-mist">{t("No features match these filters.")}</p>;
  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <section
        className="flex flex-col rounded-2xl border border-white/10 bg-basalt/90 p-5"
        aria-live="polite"
      >
        {done ? (
          <>
            <p className="section-label">{timeUp ? t("Time's up") : t("Finished")}</p>
            <p className="mt-2 font-display text-5xl text-chalk">{`${right} / ${speed ? i : order.length}`}</p>
            <p className="mt-2 text-mist">
              {speed ? t("found in 60 seconds") : t("found on the map")}
            </p>
            <button
              type="button"
              onClick={restart}
              className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-glacier px-5 font-semibold text-basalt"
            >
              {t("Play again")}
            </button>
          </>
        ) : (
          <>
            <p className="flex items-center justify-between text-sm text-mist">
              <span>
                {speed
                  ? t("{count} found", { count: right })
                  : t("Question {n} of {total} · {right} right", {
                      n: i + 1,
                      total: order.length,
                      right,
                    })}
              </span>
              {speed && (
                <span className="inline-flex items-center gap-1 text-sandstone">
                  <Timer className="size-4" aria-hidden="true" />
                  {`${timeLeft} s`}
                </span>
              )}
            </p>
            <p className="mt-4 text-sm text-mist">
              {t("Click on the map: {kind}", { kind: t(KIND_LABEL[f.kind]).toLowerCase() })}
            </p>
            <h2 className="font-display text-3xl text-chalk">{t(f.name)}</h2>
            {guess && (
              <div className="mt-4">
                <p className={`font-semibold ${ok ? "text-glacier" : "text-magma"}`}>
                  {ok
                    ? t("Correct!")
                    : t("Not quite: about {km} km from its center.", {
                        km: Math.round(km).toLocaleString("en-US"),
                      })}
                </p>
                {!speed && <p className="mt-2 leading-6 text-mist">{t(f.note)}</p>}
              </div>
            )}
            {guess && !speed && (
              <button
                type="button"
                onClick={() => {
                  setGuess(null);
                  setI(i + 1);
                }}
                className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-glacier px-5 font-semibold text-basalt"
                autoFocus
              >
                {i === order.length - 1 ? t("See my score") : t("Next")}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </section>
      <LibreMap
        center={[15, 20]}
        zoom={1.2}
        marker={guess}
        overlays={guess && f ? [ring({ ...f, name: t(f.name) }, ok ? "#3fb6a8" : "#e8613a")] : []}
        onClick={(c) => answer([c.lon, c.lat])}
        // An unlabeled ocean-floor basemap, so place names do not give the answers away.
        baseMap="bathymetry"
        inspectFeatures={false}
        label={t("World map: click where the named feature is")}
        className="h-[52vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-trench lg:h-[calc(100vh-13rem)]"
      />
    </div>
  );
}
