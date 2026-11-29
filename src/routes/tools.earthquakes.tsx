import { createFileRoute, Link } from "@tanstack/react-router";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { ClientCanvas } from "@/components/globe/client-canvas";
import { EarthMesh } from "@/components/globe/earth";
import { PlateLines } from "@/labs/shared/geo-globe";
import { fmtLatLon, latLonToXYZ } from "@/lib/geo";
import { headFor } from "@/lib/seo";
import { usePreferences } from "@/lib/preferences";
import { kmToMi } from "@/lib/units";
import {
  DEPTH_COLOUR,
  FEEDS,
  QuakeError,
  boundarySegments,
  depthClass,
  distanceToBoundaryKm,
  fetchQuakes,
  markerRadius,
  type FeedId,
  type Quake,
} from "@/lib/quakes";
import {
  HALF_WIDTH_KM,
  MAX_LENGTH_KM,
  MIN_LENGTH_KM,
  MAGNITUDES,
  MIN_MAGNITUDE,
  EVENT_LIMIT,
  SECTIONS,
  SECTION_YEARS,
  boundaryCrossings,
  catalogUrl,
  fetchCatalog,
  inSection,
  lineFits,
  lineParam,
  parseLine,
  pointOnSection,
  sectionCsv,
  sectionFrame,
  type CatalogQuake,
  type Frame,
  type LatLon,
  type SectionQuake,
} from "@/lib/quake-section";
import { PickSurface, SectionChart, SectionOnGlobe } from "@/components/quake-section";
import { msg, useLang, useT, type Lang, type Vars } from "@/lib/i18n";

export const Route = createFileRoute("/tools/earthquakes")({
  component: EarthquakesTool,
  head: () =>
    headFor({
      title: "Live earthquakes",
      description:
        "Recent earthquakes from the USGS on a 3D globe with plate boundaries. Compare where earthquakes happen, how deep they are and how strong they were.",
      path: "/tools/earthquakes",
    }),
});

const NEAR_KM = 200;
/** Whole numbers in US style (6,371), which the Spanish pages use too. */
const whole = (value: number) => Math.round(value).toLocaleString("en-US");
const CHIP = "min-h-11 rounded-full border px-4 text-sm";
const CHIP_ON = "border-glacier bg-glacier/15 text-chalk";
const CHIP_OFF = "border-white/20 text-mist hover:text-chalk";
const R = 1.004;

type FeedProblem = { text: string; vars?: Vars };

function useQuakeFeed(feed: FeedId) {
  const [state, setState] = useState<{
    feed: FeedId;
    quakes: Quake[] | null;
    error: FeedProblem | null;
    loadedAt: number | null;
  }>({ feed, quakes: null, error: null, loadedAt: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ feed, quakes: null, error: null, loadedAt: null });
    fetchQuakes(feed, controller.signal)
      .then((quakes) => {
        if (!controller.signal.aborted)
          setState({ feed, quakes, error: null, loadedAt: Date.now() });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setState({
            feed,
            quakes: null,
            error:
              e instanceof QuakeError
                ? { text: e.message, vars: e.vars }
                : { text: msg("The earthquake feed is unavailable.") },
            loadedAt: null,
          });
      });
    return () => controller.abort();
  }, [feed, version]);
  return { ...state, retry: () => setVersion((v) => v + 1) };
}

const loaded = new Map<string, { quakes: CatalogQuake[]; complete: boolean }>();

/** The catalog's events inside a section's band, fetched once per line and day. */
function useSectionQuakes(frame: Frame | null, magnitude: number) {
  const url = useMemo(
    () => (frame ? catalogUrl(frame, Date.now(), magnitude) : null),
    [frame, magnitude],
  );
  const [state, setState] = useState<{
    url: string | null;
    quakes: SectionQuake[] | null;
    complete: boolean;
    error: FeedProblem | null;
  }>({ url: null, quakes: null, complete: true, error: null });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!url || !frame) return;
    const hit = loaded.get(url);
    if (hit) {
      setState({ url, quakes: inSection(frame, hit.quakes), complete: hit.complete, error: null });
      return;
    }
    const controller = new AbortController();
    setState({ url, quakes: null, complete: true, error: null });
    fetchCatalog(url, controller.signal).then(
      (result) => {
        loaded.set(url, result);
        if (!controller.signal.aborted)
          setState({
            url,
            quakes: inSection(frame, result.quakes),
            complete: result.complete,
            error: null,
          });
      },
      (e) => {
        if (!controller.signal.aborted)
          setState({
            url,
            quakes: null,
            complete: true,
            error:
              e instanceof QuakeError
                ? { text: e.message, vars: e.vars }
                : { text: msg("The earthquake catalog is unavailable.") },
          });
      },
    );
    return () => controller.abort();
  }, [url, frame, version]);
  // Until the effect has run for a new line, the old line's events are not this line's.
  const current = state.url === url;
  return {
    quakes: current ? state.quakes : null,
    complete: current ? state.complete : true,
    error: current ? state.error : null,
    retry: () => setVersion((v) => v + 1),
  };
}

type PlateGeo = {
  features: {
    properties?: { class?: string };
    geometry: { type: string; coordinates: unknown };
  }[];
};

function usePlateBoundaries() {
  const [geo, setGeo] = useState<PlateGeo | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/geo/plate-boundaries.json")
      .then((r) => r.json())
      .then((data) => live && setGeo(data))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return geo;
}

function useBoundaryDistances(quakes: Quake[] | null, geo: PlateGeo | null) {
  const segments = useMemo(() => (geo ? boundarySegments(geo) : null), [geo]);
  return useMemo(
    () =>
      quakes && segments
        ? new Map(quakes.map((q) => [q.id, distanceToBoundaryKm(q.lat, q.lon, segments)]))
        : null,
    [quakes, segments],
  );
}

function QuakePoints({
  quakes,
  selected,
  onSelect,
}: {
  quakes: Quake[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D(),
      c = new THREE.Color();
    quakes.forEach((q, i) => {
      o.position.set(...latLonToXYZ(q.lat, q.lon, R));
      o.scale.setScalar(markerRadius(q.mag) * (q.id === selected ? 1.6 : 1));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(DEPTH_COLOUR[depthClass(q.depthKm)]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    invalidate();
  }, [quakes, selected, invalidate]);
  return (
    <instancedMesh
      key={quakes.length}
      ref={mesh}
      args={[undefined, undefined, quakes.length]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.instanceId !== undefined) onSelect(quakes[e.instanceId].id);
      }}
    >
      <sphereGeometry args={[1, 14, 10]} />
      <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
    </instancedMesh>
  );
}

/** Turns the camera to face a point on the globe, keeping its distance. */
function FocusOn({ point }: { point: LatLon | null }) {
  const { camera, invalidate } = useThree();
  const goal = useRef<THREE.Vector3 | null>(null);
  useEffect(() => {
    if (!point) return;
    goal.current = new THREE.Vector3(...latLonToXYZ(point.lat, point.lon, 1))
      .normalize()
      .multiplyScalar(camera.position.length());
    invalidate();
  }, [point, camera, invalidate]);
  useFrame((_, dt) => {
    if (!goal.current) return;
    const len = camera.position.length();
    camera.position.lerp(goal.current, Math.min(1, dt * 4)).setLength(len);
    camera.lookAt(0, 0, 0);
    if (camera.position.distanceTo(goal.current) < 0.002) goal.current = null;
    invalidate();
  });
  return null;
}

function SelectedRing({ quake }: { quake: Quake | null }) {
  const ref = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => {
    if (!quake || !ref.current) return;
    const p = new THREE.Vector3(...latLonToXYZ(quake.lat, quake.lon, R + 0.002));
    ref.current.position.copy(p);
    ref.current.lookAt(p.clone().multiplyScalar(2));
  }, [quake]);
  if (!quake) return null;
  const r = markerRadius(quake.mag) * 1.6 + 0.012;
  return (
    <mesh ref={ref}>
      <ringGeometry args={[r, r + 0.006, 48]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

const fmtTime = (t: number, lang: Lang) =>
  new Date(t).toLocaleString(lang === "es" ? "es-US" : "en-US", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  }) + " UTC";

function EarthquakesTool() {
  const t = useT();
  const lang = useLang();
  const units = usePreferences((s) => s.units);
  // Kilometers as USGS reports them, with miles alongside for readers who chose US units.
  const km = (value: number) =>
    units === "us" ? `${whole(value)} km (${whole(kmToMi(value))} mi)` : `${whole(value)} km`;
  const [feed, setFeed] = useState<FeedId>("4.5_week");
  const { quakes, error, loadedAt, retry } = useQuakeFeed(feed);
  const plates = usePlateBoundaries();
  const distances = useBoundaryDistances(quakes, plates);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = quakes?.find((q) => q.id === selectedId) ?? null;
  const near = distances ? [...distances.values()].filter((d) => d <= NEAR_KM).length : null;
  const counts = useMemo(() => {
    const c = { shallow: 0, intermediate: 0, deep: 0 };
    for (const q of quakes ?? []) c[depthClass(q.depthKm)]++;
    return c;
  }, [quakes]);

  // Depth cross-section: a preset line, or one the reader draws on the globe.
  const [sectionId, setSectionId] = useState(SECTIONS[0].id);
  const [custom, setCustom] = useState<{ from: LatLon; to: LatLon } | null>(null);
  const [drawing, setDrawing] = useState<{ from: LatLon | null } | null>(null);
  const [badLine, setBadLine] = useState(false);
  const [sectionFocus, setSectionFocus] = useState<LatLon | null>(null);
  const [magnitude, setMagnitude] = useState(SECTIONS[0].magnitude ?? MIN_MAGNITUDE);
  // Nothing is fetched until a shared link has been read, so a linked section loads first.
  const [linkRead, setLinkRead] = useState(false);
  const preset = SECTIONS.find((s) => s.id === sectionId) ?? SECTIONS[0];
  const line = sectionId === "custom" && custom ? custom : preset;
  const frame = useMemo(() => sectionFrame(line.from, line.to), [line]);
  const section = useSectionQuakes(linkRead ? frame : null, magnitude);
  const crossings = useMemo(
    () => (plates ? boundaryCrossings(frame, plates) : []),
    [frame, plates],
  );
  const sectionCounts = useMemo(() => {
    const c = { shallow: 0, intermediate: 0, deep: 0 };
    for (const q of section.quakes ?? []) c[depthClass(q.depthKm)]++;
    return { shallow: whole(c.shallow), intermediate: whole(c.intermediate), deep: whole(c.deep) };
  }, [section.quakes]);
  const deepest = useMemo(
    () =>
      (section.quakes ?? []).reduce<SectionQuake | null>(
        (d, q) => (!d || q.depthKm > d.depthKm ? q : d),
        null,
      ),
    [section.quakes],
  );
  const globeRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const smooth = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const fromLabel =
    sectionId === "custom" ? fmtLatLon(line.from.lat, line.from.lon, 1, lang) : t(preset.fromLabel);
  const toLabel =
    sectionId === "custom" ? fmtLatLon(line.to.lat, line.to.lon, 1, lang) : t(preset.toLabel);

  // A shared link can name a preset (?section=japan) or a drawn line (?line=lat,lon,lat,lon).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const drawn = parseLine(q.get("line"));
    const named = SECTIONS.find((s) => s.id === q.get("section"));
    if (drawn && lineFits(drawn.from, drawn.to)) {
      setCustom(drawn);
      setSectionId("custom");
    } else if (named) {
      setSectionId(named.id);
      setMagnitude(named.magnitude ?? MIN_MAGNITUDE);
    }
    const linked = drawn ?? named;
    if (linked) {
      const f = sectionFrame(linked.from, linked.to);
      setSectionFocus(pointOnSection(f, f.lengthKm / 2));
    }
    const mag = Number(q.get("mag"));
    if ((MAGNITUDES as readonly number[]).includes(mag)) setMagnitude(mag);
    setLinkRead(true);
  }, []);
  const firstLine = useRef(true);
  useEffect(() => {
    if (firstLine.current) {
      firstLine.current = false;
      return;
    }
    const q = new URLSearchParams(window.location.search);
    q.delete("section");
    q.delete("line");
    q.delete("mag");
    if (sectionId === "custom" && custom) q.set("line", lineParam(custom.from, custom.to));
    else q.set("section", sectionId);
    q.set("mag", String(magnitude));
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${q}`);
  }, [sectionId, custom, magnitude]);

  function chooseSection(id: string) {
    const next = id === "custom" ? custom : SECTIONS.find((s) => s.id === id);
    if (!next) return;
    setSectionId(id);
    if (id !== "custom")
      setMagnitude(SECTIONS.find((s) => s.id === id)?.magnitude ?? MIN_MAGNITUDE);
    setDrawing(null);
    setSelectedId(null);
    const f = sectionFrame(next.from, next.to);
    setSectionFocus(pointOnSection(f, f.lengthKm / 2));
  }
  function startDrawing() {
    setDrawing({ from: null });
    setBadLine(false);
    setSelectedId(null);
    globeRef.current?.scrollIntoView({ behavior: smooth(), block: "center" });
  }
  function showLine(from: LatLon, to: LatLon) {
    setCustom({ from, to });
    setSectionId("custom");
    setDrawing(null);
    setBadLine(false);
  }
  function pick(point: LatLon) {
    if (!drawing) return;
    if (!drawing.from) {
      setDrawing({ from: point });
      setBadLine(false);
    } else if (!lineFits(drawing.from, point)) setBadLine(true);
    else {
      showLine(drawing.from, point);
      sectionRef.current?.scrollIntoView({ behavior: smooth(), block: "start" });
    }
  }
  const [coordProblem, setCoordProblem] = useState(false);
  function submitCoordinates(form: HTMLFormElement) {
    const v = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;
    const drawn = parseLine([v("aLat"), v("aLon"), v("bLat"), v("bLon")].join(","));
    if (!drawn || !lineFits(drawn.from, drawn.to)) return setCoordProblem(true);
    setCoordProblem(false);
    showLine(drawn.from, drawn.to);
    const f = sectionFrame(drawn.from, drawn.to);
    setSectionFocus(pointOnSection(f, f.lengthKm / 2));
  }
  function downloadSection() {
    if (!section.quakes) return;
    const blob = new Blob([sectionCsv(section.quakes, t)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `geolens-cross-section-${sectionId}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const lineLimits = { min: km(MIN_LENGTH_KM), max: km(MAX_LENGTH_KM) };
  const sectionSummary = section.quakes
    ? section.quakes.length === 0
      ? t(
          "No earthquakes of magnitude {mag} or more in the past {years} years lie within {width} of this line.",
          {
            mag: magnitude,
            years: SECTION_YEARS,
            width: km(HALF_WIDTH_KM),
          },
        )
      : section.quakes.length === 1
        ? t(
            "{n} earthquake of magnitude {mag} or more in the past {years} years, within {width} of the line.",
            {
              n: section.quakes.length.toLocaleString("en-US"),
              mag: magnitude,
              years: SECTION_YEARS,
              width: km(HALF_WIDTH_KM),
            },
          )
        : t(
            "{n} earthquakes of magnitude {mag} or more in the past {years} years, within {width} of the line.",
            {
              n: section.quakes.length.toLocaleString("en-US"),
              mag: magnitude,
              years: SECTION_YEARS,
              width: km(HALF_WIDTH_KM),
            },
          )
    : "";
  const deepestLine = deepest
    ? t("The deepest is {depth} down, {distance} from A.", {
        depth: km(deepest.depthKm),
        distance: km(deepest.alongKm),
      })
    : "";

  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-24 pt-24">
      <p className="section-label">
        <Link to="/tools" className="hover:text-chalk">
          {t("Tools")}
        </Link>
      </p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">{t("Live earthquakes")}</h1>
      <p className="mt-4 max-w-3xl text-lg leading-8 text-mist">
        {t(
          "Recent earthquakes recorded by the US Geological Survey, plotted on a 3D globe with today’s plate boundaries. Look for where they cluster, and how deep they are.",
        )}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section aria-label={t("Earthquake globe")}>
          <div
            ref={globeRef}
            className="relative aspect-square max-h-[640px] w-full overflow-hidden rounded-2xl border border-white/10 bg-void"
          >
            <ClientCanvas
              camera={{ position: [0.8, 1.2, 3.2], fov: 38 }}
              className="absolute inset-0"
            >
              <EarthMesh lighting="viewer" clouds={false} halo={false} glint={false} radius={1} />
              <Suspense fallback={null}>
                <PlateLines radius={1.003} />
              </Suspense>
              {quakes && (
                <QuakePoints
                  quakes={quakes}
                  selected={selectedId}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setSectionFocus(null);
                  }}
                />
              )}
              <SelectedRing quake={selected} />
              <FocusOn point={selected} />
              <FocusOn point={sectionFocus} />
              <SectionOnGlobe frame={drawing ? null : frame} start={drawing?.from} />
              {drawing && <PickSurface onPick={pick} />}
              <OrbitControls enablePan={false} minDistance={1.6} maxDistance={6} />
            </ClientCanvas>
            {drawing && (
              <div className="absolute inset-x-4 top-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-basalt/90 p-3 text-sm">
                <p role="status" className="flex-1 text-chalk">
                  {drawing.from
                    ? t("Now select the end of the line (B).")
                    : t("Select the start of the line (A) on the globe.")}
                  {badLine && (
                    <span className="block text-mist">
                      {t("Choose two points between {min} and {max} apart.", lineLimits)}
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setDrawing(null)}
                  className="min-h-11 rounded-full border border-white/20 px-4 text-ice"
                >
                  {t("Cancel")}
                </button>
              </div>
            )}
            {!quakes && (
              <div
                role="status"
                className="absolute inset-x-4 bottom-4 rounded-xl border border-white/10 bg-basalt/90 p-4 text-sm"
              >
                {error ? (
                  <>
                    <p className="text-chalk">{t(error.text, error.vars)}</p>
                    <button
                      type="button"
                      onClick={retry}
                      className="mt-2 min-h-11 rounded-full border border-white/20 px-4 text-ice"
                    >
                      {t("Try again")}
                    </button>
                  </>
                ) : (
                  <p className="text-mist">{t("Loading recent earthquakes…")}</p>
                )}
              </div>
            )}
          </div>
          <ul
            className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mist"
            aria-label={t("Key")}
          >
            {(["shallow", "intermediate", "deep"] as const).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block size-3 rounded-full"
                  style={{ background: DEPTH_COLOUR[k] }}
                />
                {k === "shallow"
                  ? t("Shallow focus: under {depth}", { depth: km(70) })
                  : k === "intermediate"
                    ? t("Intermediate: {top} to {bottom}", { top: km(70), bottom: km(300) })
                    : t("Deep: over {depth}", { depth: km(300) })}
              </li>
            ))}
            <li>{t("Lines: plate boundaries · larger dot: higher magnitude")}</li>
          </ul>
          <p className="mt-2 text-xs leading-5 text-mist">
            {t(
              "Dots mark epicenters and are enlarged to be visible; they are not to scale. Drag to rotate the globe and select a dot or a row in the list to focus on it.",
            )}
          </p>
        </section>

        <section aria-label={t("Earthquake data")} className="space-y-5">
          <label className="block text-sm text-mist">
            {t("Show")}
            <select
              value={feed}
              onChange={(e) => {
                setFeed(e.target.value as FeedId);
                setSelectedId(null);
              }}
              className="mt-1 block min-h-11 w-full rounded-xl border border-white/15 bg-basalt px-3 text-chalk"
            >
              {FEEDS.map((f) => (
                <option key={f.id} value={f.id}>
                  {t(f.label)}
                </option>
              ))}
            </select>
          </label>

          {quakes && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <p className="font-display text-3xl text-chalk">
                {quakes.length === 1
                  ? t("{n} earthquake", { n: 1 })
                  : t("{n} earthquakes", { n: quakes.length.toLocaleString("en-US") })}
              </p>
              {near !== null && quakes.length > 0 && (
                <p className="mt-2 leading-7 text-chalk/90">
                  <strong className="text-glacier">
                    {Math.round((100 * near) / quakes.length)}%
                  </strong>{" "}
                  {t("({near} of {total}) lie within {distance} of a plate boundary.", {
                    near,
                    total: quakes.length,
                    distance: km(NEAR_KM),
                  })}
                </p>
              )}
              <p className="mt-2 text-sm leading-6 text-mist">
                {t("{shallow} shallow · {intermediate} intermediate · {deep} deep", counts)}
              </p>
              <p className="mt-3 text-sm leading-6 text-mist">
                {t(
                  "Deep earthquakes happen only where a cold oceanic plate sinks into the mantle at a subduction zone. Find them, then look at which side of the trench they lie.",
                )}
              </p>
            </div>
          )}

          {quakes && quakes.length > 0 && (
            <div>
              <h2 className="section-label">{t("Strongest in this period")}</h2>
              <ol className="mt-2 divide-y divide-white/10 rounded-2xl border border-white/10">
                {quakes.slice(0, 8).map((q) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(q.id)}
                      aria-pressed={q.id === selectedId}
                      className={`flex min-h-11 w-full items-start gap-3 px-4 py-3 text-left ${q.id === selectedId ? "bg-glacier/10" : "hover:bg-white/[0.04]"}`}
                    >
                      <span className="w-12 shrink-0 font-mono text-lg text-chalk">
                        {q.mag.toFixed(1)}
                      </span>
                      <span className="flex-1">
                        {/* USGS names the place in English. */}
                        {q.place ? (
                          <span lang="en" className="block text-sm text-chalk">
                            {q.place}
                          </span>
                        ) : (
                          <span className="block text-sm text-chalk">{t("Unnamed location")}</span>
                        )}
                        <span className="block text-xs text-mist">
                          {t("{time} · depth {depth}", {
                            time: fmtTime(q.time, lang),
                            depth: km(q.depthKm),
                          })}
                          {distances?.has(q.id)
                            ? t(" · {distance} from a boundary", {
                                distance: km(distances.get(q.id)!),
                              })
                            : ""}
                          {q.tsunami ? t(" · tsunami alert issued") : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {selected?.url && (
            <p className="text-sm">
              <a
                href={selected.url}
                target="_blank"
                rel="noreferrer"
                className="text-ice underline"
              >
                {t("USGS event page for the selected earthquake")}
              </a>
            </p>
          )}

          <div className="text-xs leading-5 text-mist">
            <p>
              {t(
                "Data: USGS Earthquake Hazards Program (public domain), refreshed by USGS every minute. Magnitudes and locations can be revised after an event.",
              )}
              {loadedAt ? t(" Loaded {time}.", { time: fmtTime(loadedAt, lang) }) : ""}
            </p>
            <p className="mt-1">
              {t(
                "Plate boundaries: Bird (2003) PB2002 model. Distances are measured to the nearest boundary line.",
              )}
            </p>
            <p className="mt-2">
              {t("Explore the processes: ")}
              <Link to="/lab/$slug" params={{ slug: "earthquakes" }} className="text-ice underline">
                {t("Earthquakes lab")}
              </Link>
              {" · "}
              <Link
                to="/lab/$slug"
                params={{ slug: "plate-boundaries" }}
                className="text-ice underline"
              >
                {t("Plate boundaries lab")}
              </Link>
            </p>
          </div>
        </section>
      </div>

      <section ref={sectionRef} aria-labelledby="cross-section" className="mt-16 scroll-mt-24">
        <h2 id="cross-section" className="font-display text-3xl md:text-4xl">
          {t("Depth cross-section")}
        </h2>
        <p className="mt-3 max-w-3xl text-lg leading-8 text-mist">
          {t(
            "Slice through the Earth along a line and see the earthquakes beneath it from the side. Where one plate sinks beneath another, they form a sloping band that traces the sinking plate.",
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t("Choose a section")}>
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={sectionId === s.id}
              onClick={() => chooseSection(s.id)}
              className={`${CHIP} ${sectionId === s.id ? CHIP_ON : CHIP_OFF}`}
            >
              {t(s.name)}
            </button>
          ))}
          {custom && (
            <button
              type="button"
              aria-pressed={sectionId === "custom"}
              onClick={() => chooseSection("custom")}
              className={`${CHIP} ${sectionId === "custom" ? CHIP_ON : CHIP_OFF}`}
            >
              {t("Your line")}
            </button>
          )}
          <button
            type="button"
            aria-pressed={Boolean(drawing)}
            onClick={startDrawing}
            className={`${CHIP} border-dashed ${drawing ? CHIP_ON : CHIP_OFF}`}
          >
            {t("Draw your own line")}
          </button>
        </div>
        <label className="mt-4 flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mist">
          {t("Smallest magnitude")}
          <select
            value={magnitude}
            onChange={(e) => setMagnitude(Number(e.target.value))}
            className="min-h-11 rounded-xl border border-white/15 bg-basalt px-3 text-chalk"
          >
            {MAGNITUDES.map((m) => (
              <option key={m} value={m}>
                {t("M{mag} and larger", { mag: m })}
              </option>
            ))}
          </select>
          <span className="basis-full text-xs leading-5">
            {t(
              "Below magnitude 4.5 the catalog is complete only where seismometers are close together, as in much of the United States.",
            )}
          </span>
        </label>
        <p className="mt-4 max-w-3xl leading-7 text-chalk/90">
          {sectionId === "custom"
            ? t("Your line runs {length} from A to B. It is drawn on the globe above.", {
                length: km(frame.lengthKm),
              })
            : `${t(preset.about)} ${t("It is drawn on the globe above.")}`}
        </p>

        <div className="ink-band mt-5 rounded-2xl border border-white/10 p-4 md:p-5">
          {section.quakes ? (
            <SectionChart
              frame={frame}
              quakes={section.quakes}
              crossings={crossings}
              fromLabel={fromLabel}
              toLabel={toLabel}
              km={km}
              label={[
                t("Depth cross-section from A ({from}) to B ({to}).", {
                  from: fromLabel,
                  to: toLabel,
                }),
                sectionSummary,
                section.quakes.length
                  ? t(
                      "{shallow} shallow · {intermediate} intermediate · {deep} deep",
                      sectionCounts,
                    )
                  : "",
                deepestLine,
              ]
                .filter(Boolean)
                .join(" ")}
            />
          ) : (
            <div role="status" className="grid min-h-[320px] place-items-center p-6 text-center">
              {section.error ? (
                <div>
                  <p className="text-chalk">{t(section.error.text, section.error.vars)}</p>
                  <button
                    type="button"
                    onClick={section.retry}
                    className="mt-3 min-h-11 rounded-full border border-white/20 px-4 text-ice"
                  >
                    {t("Try again")}
                  </button>
                </div>
              ) : (
                <p className="text-mist">
                  {t("Loading {years} years of earthquakes along the line…", {
                    years: SECTION_YEARS,
                  })}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          <div>
            {section.quakes && (
              <div className="space-y-2 leading-7 text-chalk/90">
                <p>{sectionSummary}</p>
                {section.quakes.length > 0 && (
                  <p className="text-sm text-mist">
                    {t(
                      "{shallow} shallow · {intermediate} intermediate · {deep} deep",
                      sectionCounts,
                    )}
                    {deepestLine && ` · ${deepestLine}`}
                  </p>
                )}
                {!section.complete && (
                  <p className="text-sm text-mist">
                    {t(
                      "This area has more earthquakes than one request returns, so only the {limit} strongest were loaded.",
                      { limit: EVENT_LIMIT.toLocaleString("en-US") },
                    )}
                  </p>
                )}
              </div>
            )}
            <ul
              className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mist"
              aria-label={t("Key")}
            >
              {(["shallow", "intermediate", "deep"] as const).map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="inline-block size-3 rounded-full"
                    style={{ background: DEPTH_COLOUR[k] }}
                  />
                  {k === "shallow"
                    ? t("Shallow")
                    : k === "intermediate"
                      ? t("Intermediate")
                      : t("Deep")}
                </li>
              ))}
              <li>{t("Larger dot: higher magnitude")}</li>
              <li>
                <span aria-hidden>▼ </span>
                {t("Trench (subduction boundary)")}
              </li>
              <li>
                <span aria-hidden>▽ </span>
                {t("Other plate boundary")}
              </li>
            </ul>
            <div className="mt-4 space-y-2 text-xs leading-5 text-mist">
              <p>
                {t(
                  "Each dot is the focus of one earthquake, the place underground where it started, seen from the side. Point at a dot to see its details.",
                )}
              </p>
              <p>
                {t(
                  "Distances run along Earth’s surface from A. The section is drawn flat, without Earth’s curve.",
                )}
              </p>
              <p>
                {t(
                  "When the depth of a shallow earthquake cannot be measured, USGS gives it a standard depth, often 10 km. A straight row of dots at that depth comes from this practice, not from the rock.",
                )}
              </p>
              <p>
                {t(
                  "Data: USGS earthquake catalog (public domain), magnitude {mag} and larger in the past {years} years, up to {width} either side of the line. Trenches and plate boundaries: Bird (2003) PB2002 model.",
                  { mag: magnitude, years: SECTION_YEARS, width: km(HALF_WIDTH_KM) },
                )}
              </p>
            </div>
            {section.quakes && section.quakes.length > 0 && (
              <button
                type="button"
                onClick={downloadSection}
                className="mt-4 min-h-11 rounded-full border border-white/20 px-4 text-sm text-ice"
              >
                {t("Download these earthquakes (CSV)")}
              </button>
            )}
          </div>

          <div>
            <h3 className="section-label">{t("Questions to explore")}</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 leading-7 text-chalk/90">
              <li>
                {t(
                  "Which way does the band of earthquakes slope? That is the way the plate is sinking.",
                )}
              </li>
              <li>{t("How deep does the band reach, and how far is that from the trench?")}</li>
              <li>
                {t(
                  "Compare two sections. Where does the plate sink most steeply, and where does it reach deepest?",
                )}
              </li>
              <li>
                {t(
                  "Draw a line across a mid-ocean ridge, such as the Mid-Atlantic Ridge. How deep are its earthquakes, and why?",
                )}
              </li>
            </ol>
            <details className="mt-6 rounded-2xl border border-white/10 p-4">
              <summary className="min-h-11 cursor-pointer py-2 text-sm text-chalk">
                {t("Enter the ends as coordinates")}
              </summary>
              <form
                key={`${line.from.lat},${line.from.lon},${line.to.lat},${line.to.lon}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCoordinates(e.currentTarget);
                }}
                className="mt-3 space-y-4 text-sm"
              >
                {(["a", "b"] as const).map((end) => {
                  const p = end === "a" ? line.from : line.to;
                  return (
                    <fieldset key={end} className="grid grid-cols-2 gap-3">
                      <legend className="col-span-2 mb-1 text-mist">
                        {end === "a" ? t("Start (A)") : t("End (B)")}
                      </legend>
                      <label className="block text-mist">
                        {t("Latitude")}
                        <input
                          name={`${end}Lat`}
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={-90}
                          max={90}
                          required
                          defaultValue={Number(p.lat.toFixed(2))}
                          className="mt-1 block min-h-11 w-full rounded-xl border border-white/15 bg-basalt px-3 text-chalk"
                        />
                      </label>
                      <label className="block text-mist">
                        {t("Longitude")}
                        <input
                          name={`${end}Lon`}
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={-180}
                          max={180}
                          required
                          defaultValue={Number(p.lon.toFixed(2))}
                          className="mt-1 block min-h-11 w-full rounded-xl border border-white/15 bg-basalt px-3 text-chalk"
                        />
                      </label>
                    </fieldset>
                  );
                })}
                <p className="text-xs leading-5 text-mist">
                  {t(
                    "Degrees: north and east are positive, south and west negative. The ends must be {min} to {max} apart.",
                    lineLimits,
                  )}
                </p>
                {coordProblem && (
                  <p role="alert" className="text-chalk">
                    {t("Choose two points between {min} and {max} apart.", lineLimits)}
                  </p>
                )}
                <button
                  type="submit"
                  className="min-h-11 rounded-full border border-white/20 px-4 text-ice"
                >
                  {t("Show this section")}
                </button>
              </form>
            </details>
          </div>
        </div>
      </section>
    </main>
  );
}
