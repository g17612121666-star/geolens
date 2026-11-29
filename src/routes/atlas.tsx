import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowLeftRight, MapPin, Search, SlidersHorizontal } from "lucide-react";
import {
  ATLAS,
  atlasClimate,
  atlasClimateDetail,
  ATLAS_BY_ID,
  atlasLabs,
  atlasPhoto,
  atlasPlaceLabel,
  atlasSearch,
  atlasTectonics,
  CLIMATE_LABEL,
  TECTONIC_LABEL,
  type AtlasKind,
  type AtlasPlace,
  type TectonicSetting,
} from "@/lib/atlas-data";
import { LibreMap } from "@/components/map/libre-map";
import { MapDot } from "@/components/map/mini-map";
import { ZoomableImage } from "@/components/zoomable-image";
import { fmtLatLon, haversineKm } from "@/lib/geo";
import { headFor } from "@/lib/seo";
import { msg, useLang, useT } from "@/lib/i18n";
import { spanishAtlasSearch, useLocalAtlas } from "@/lib/atlas-es";
import { LAB_BY_SLUG, useLabSummary } from "@/lib/labs/catalog";
import { usePhotoText } from "@/lib/photos-es";
import "@/components/atlas-weather.css";

type AtlasSearch = {
  place?: string;
  vs?: string;
  tab?: string;
  q?: string;
  climate?: string;
  tectonic?: string;
};
export const Route = createFileRoute("/atlas")({
  component: AtlasPage,
  validateSearch: (s: Record<string, unknown>): AtlasSearch =>
    Object.fromEntries(
      ["place", "vs", "tab", "q", "climate", "tectonic"]
        .filter((k) => typeof s[k] === "string")
        .map((k) => [k, s[k]]),
    ),
  head: () =>
    headFor({
      title: "Atlas",
      description:
        "Read real landscapes, compare places and explore the Earth processes behind them in free interactive 3D labs.",
      path: "/atlas",
    }),
});
const TABS: { id: string; label: string; kinds: AtlasKind[] }[] = [
  { id: "world", label: msg("World"), kinds: ["country", "city"] },
  { id: "uk", label: msg("United Kingdom"), kinds: ["uk-nation", "uk-county", "uk-place"] },
  { id: "us", label: msg("US states"), kinds: ["us-state"] },
];
/** US-first: with no place in the link, the atlas opens on the United States. */
const DEFAULT_PLACE = ATLAS_BY_ID.us;
const placeTab = (p: AtlasPlace) =>
  p.kind.startsWith("uk-") ? "uk" : p.kind === "us-state" ? "us" : "world";
const climateName = (p: AtlasPlace) =>
  CLIMATE_LABEL[atlasClimate(p)].replace(/^[A-E] /, "").replace(/^./, (s) => s.toUpperCase());
const PROCESS_NOTES: Record<string, string> = {
  coasts: msg(
    "Look at the shape of the shoreline. Explore how waves and sediment transport build spits and cut back cliffs.",
  ),
  glaciers: msg(
    "Look for broad valleys and deposits left by moving ice. Follow the erosion and deposition that create these landforms.",
  ),
  fronts: msg(
    "Explore how warm and cold air meet, then connect their movement to cloud and rainfall patterns.",
  ),
  hotspots: msg(
    "Follow a moving plate over a volcanic source and see how an island chain can record its motion.",
  ),
  "seafloor-spreading": msg(
    "See how new oceanic crust forms as plates separate, and how magnetic stripes preserve that history.",
  ),
  "plate-boundaries": msg(
    "Compare plates moving apart, sliding past each other and converging. What landforms would each movement produce?",
  ),
  earthquakes: msg(
    "Follow stress building along a fault, then examine how its release sends waves through the Earth.",
  ),
  volcanoes: msg(
    "Compare magma and eruption styles to explain why volcanic landscapes take different forms.",
  ),
  "folds-faults": msg(
    "Examine how compression folds rock and how fractures allow blocks of crust to move.",
  ),
  "tropical-cyclone": msg(
    "Explore the warm ocean, moisture and rotation that allow a tropical cyclone to develop.",
  ),
  karst: msg(
    "Follow slightly acidic water through limestone and see how it enlarges joints into caves and other karst features.",
  ),
  rivers: msg(
    "Follow water and sediment downstream to connect channel shape with erosion and deposition.",
  ),
  "river-erosion": msg(
    "Compare where a river erodes and deposits sediment as its flow and channel shape change.",
  ),
  "rain-shadow": msg(
    "Move moist air across a mountain and compare rainfall on the windward and leeward sides.",
  ),
  "soil-profile": msg(
    "Look beneath the surface to see how parent material, water and living organisms shape a soil profile.",
  ),
  graticule: msg(
    "Use latitude and longitude to locate this reference point, then compare its position with another place.",
  ),
};
function AtlasPage() {
  const t = useT();
  const local = useLocalAtlas();
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  const q = search.q ?? "";
  // Spanish readers find places by their Spanish names and capitals as well as the English ones.
  const hits = useMemo(() => {
    const english = atlasSearch(q);
    if (!local.es) return english;
    const best = new Map(english.map((h) => [h.place.id, h]));
    for (const h of spanishAtlasSearch(q, local.es)) {
      const seen = best.get(h.place.id);
      if (!seen || h.score > seen.score) best.set(h.place.id, h);
    }
    return [...best.values()].sort(
      (a, b) =>
        b.score - a.score ||
        local.place(a.place).name.localeCompare(local.place(b.place).name, "es"),
    );
  }, [q, local]);
  // An unknown place id shows a "not found" panel; it never silently swaps in another place.
  const requested = search.place ? (ATLAS_BY_ID[search.place] ?? null) : undefined;
  const english =
    requested === null ? null : (requested ?? (q.trim() ? hits[0]?.place : null) ?? DEFAULT_PLACE);
  const shown = english && local.place(english);
  const versus = ATLAS.find((p) => p.id === search.vs && p.id !== shown?.id);
  const vs = versus ? local.place(versus) : null;
  const tab = TABS.some((t) => t.id === search.tab)
    ? search.tab!
    : shown
      ? placeTab(shown)
      : "world";
  const climate = search.climate ?? "all",
    tectonic = search.tectonic ?? "all";
  const [notice, setNotice] = useState(""),
    [projector, setProjector] = useState(false);
  const [zoom, setZoom] = useState(5),
    [baseMap, setBaseMap] = useState<"vector" | "relief">("vector");
  function update(changes: Partial<AtlasSearch>) {
    void navigate({ search: (prev) => ({ ...prev, ...changes }), replace: true });
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        (/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) || e.target.isContentEditable)
      )
        return;
      // Ctrl/Cmd+P is the browser's print shortcut, not projector mode.
      if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey)
        setProjector((v) => !v);
      if (e.key === "Escape") setProjector(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const needle = q.trim();
  const list = useMemo(
    () =>
      (needle
        ? hits
        : ATLAS.filter((p) => TABS.find((t) => t.id === tab)!.kinds.includes(p.kind)).map(
            (place) => ({ place, match: undefined as string | undefined }),
          )
      ).filter(
        ({ place: p }) =>
          (climate === "all" || atlasClimate(p) === climate) &&
          (tectonic === "all" || atlasTectonics(p).includes(tectonic as TectonicSetting)),
      ),
    [needle, hits, tab, climate, tectonic],
  );
  // Names shared by two places (Georgia the country and the US state) get their kind added.
  const sameName = (p: AtlasPlace) =>
    ATLAS.some((o) => o.id !== p.id && o.name === p.name)
      ? `${local.place(p).name} (${t(atlasPlaceLabel(p))})`
      : local.place(p).name;
  // Keep the open place visible in the list (a horizontal strip on phones).
  useEffect(() => {
    // Scroll only the list itself, never the page.
    const item = document.querySelector<HTMLElement>(
        '.atlas-place-list [aria-current="true"]',
      )?.parentElement,
      list = item?.parentElement;
    if (!item || !list) return;
    if (list.scrollWidth > list.clientWidth)
      list.scrollLeft = item.offsetLeft - list.offsetLeft - 16;
    else if (list.scrollHeight > list.clientHeight)
      list.scrollTop = item.offsetTop - list.offsetTop - list.clientHeight / 3;
  }, [shown?.id, tab]);
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice(t("The link includes your selected places and filters."));
    } catch {
      setNotice(t("Copy the address in your browser to share these places."));
    }
  }
  function syncZoom(next: number) {
    setZoom((previous) => (Math.abs(previous - next) > 0.02 ? next : previous));
  }
  return (
    <main id="main" className={`field-page ${projector ? "field-page--projector" : ""}`}>
      <header className="field-page-heading">
        <div>
          <h1>{t("Atlas")}</h1>
          <p className="field-intro">
            {t(
              "Look closely at a landscape, find it on the map, and explore the processes that shaped it.",
            )}
          </p>
        </div>
        <div className="field-actions">
          <button className="field-button" onClick={share}>
            {t("Share this view")}
          </button>
          <button
            className="field-button"
            aria-pressed={projector}
            onClick={() => setProjector((v) => !v)}
          >
            {projector ? t("Projector on") : t("Projector off")}
          </button>
        </div>
      </header>
      {notice && (
        <p role="status" className="field-notice">
          {notice}
        </p>
      )}
      <section className="atlas-searchbar" aria-label={t("Find and compare places")}>
        <label className="field-label atlas-search">
          <span>{t("Find a place")}</span>
          <span className="field-search-input">
            <Search size={18} aria-hidden="true" />
            <input
              value={q}
              placeholder={t("Search a place or landscape")}
              onChange={(e) => update({ q: e.target.value || undefined, place: undefined })}
            />
          </span>
        </label>
        <label className="field-label">
          <span>{t("Compare with")}</span>
          <select
            value={vs?.id ?? ""}
            disabled={!shown}
            onChange={(e) => update({ place: shown?.id, vs: e.target.value || undefined })}
          >
            <option value="">{t("Choose a second place")}</option>
            {TABS.map((tab) => (
              <optgroup key={tab.id} label={t(tab.label)}>
                {ATLAS.filter((p) => tab.kinds.includes(p.kind) && p.id !== shown?.id).map((p) => (
                  <option key={p.id} value={p.id}>
                    {sameName(p)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <details className="atlas-filter-details">
          <summary className="field-button">
            <SlidersHorizontal size={16} aria-hidden="true" />{" "}
            {climate !== "all" || tectonic !== "all" ? t("Filters active") : t("Filters")}
          </summary>
          <div className="atlas-filter-panel">
            <label className="field-label">
              <span>{t("Climate at the reference point")}</span>
              <select value={climate} onChange={(e) => update({ climate: e.target.value })}>
                <option value="all">{t("All climate families")}</option>
                {Object.entries(CLIMATE_LABEL)
                  .filter(([k]) => k !== "unknown")
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {t(v)}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field-label">
              <span>{t("Regional tectonic setting")}</span>
              <select value={tectonic} onChange={(e) => update({ tectonic: e.target.value })}>
                <option value="all">{t("All settings")}</option>
                {Object.entries(TECTONIC_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {t(v)}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="field-text-button"
              onClick={() => update({ q: undefined, climate: undefined, tectonic: undefined })}
            >
              {t("Clear all filters")}
            </button>
          </div>
        </details>
      </section>
      <div className={`atlas-workspace ${projector ? "atlas-workspace--wide" : ""}`}>
        {!projector && (
          <aside className="atlas-directory" aria-label={t("Matching places")}>
            <div className="atlas-tabs" role="group" aria-label={t("Place collection")}>
              {TABS.map((item) => (
                <button
                  key={item.id}
                  aria-pressed={tab === item.id}
                  onClick={() => update({ tab: item.id, q: undefined })}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>
            <p className="atlas-result-count" role="status">
              {list.length === 1
                ? t("{count} place", { count: 1 })
                : t("{count} places", { count: list.length })}
              {needle ? t(" across all collections") : ""}
            </p>
            <ul className="atlas-place-list">
              {list.map(({ place: p, match }) => (
                <li key={p.id}>
                  <button
                    aria-current={shown?.id === p.id ? "true" : undefined}
                    onClick={() =>
                      update({
                        place: p.id,
                        tab: placeTab(p),
                        vs: vs?.id === p.id ? undefined : vs?.id,
                      })
                    }
                  >
                    <span>{local.place(p).name}</span>
                    <small>
                      {match ? `${match} · ` : ""}
                      {t(atlasPlaceLabel(p))}
                    </small>
                    {shown?.id === p.id && <ArrowRight size={16} aria-hidden="true" />}
                  </button>
                </li>
              ))}
              {!list.length && (
                <li className="atlas-empty">
                  {t("No places match. Try another search or clear a filter.")}
                  <button
                    className="field-text-button"
                    onClick={() =>
                      update({ q: undefined, climate: undefined, tectonic: undefined })
                    }
                  >
                    {t("Clear filters")}
                  </button>
                </li>
              )}
            </ul>
            {shown && !list.some(({ place }) => place.id === shown.id) && (
              <p className="atlas-result-count">
                {t("{place} remains open outside these results.", { place: shown.name })}
              </p>
            )}
            <Link className="atlas-directory-link" to="/tools/map">
              {t("Open the world map")} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        )}
        <section className="atlas-observations" aria-label={t("Place observations")}>
          {!shown ? (
            <div className="atlas-not-found" role="status">
              <h2>{t("Place not found")}</h2>
              <p>
                {t(
                  "This link asks for a place called “{place}”, which is not in the atlas. Search for a place or choose one from the list.",
                  { place: search.place ?? "" },
                )}
              </p>
              <button
                className="field-button"
                onClick={() => update({ place: DEFAULT_PLACE.id, tab: placeTab(DEFAULT_PLACE) })}
              >
                {t("Open {place}", { place: local.place(DEFAULT_PLACE).name })}
              </button>
            </div>
          ) : vs ? (
            <div className="atlas-comparison-heading">
              <div>
                <p className="section-label">{t("Compare landscapes")}</p>
                <p>
                  {t("The reference points are {km} km apart.", {
                    km: Math.round(
                      haversineKm(shown!.lat, shown!.lon, vs.lat, vs.lon),
                    ).toLocaleString("en-US"),
                  })}
                </p>
              </div>
              <div className="field-actions">
                <button
                  className="field-button"
                  onClick={() => update({ place: vs.id, vs: shown!.id, tab: placeTab(vs) })}
                >
                  <ArrowLeftRight size={16} aria-hidden="true" /> {t("Swap places")}
                </button>
                <button className="field-text-button" onClick={() => update({ vs: undefined })}>
                  {t("Show one place")}
                </button>
              </div>
            </div>
          ) : (
            <div className="atlas-comparison-suggestion">
              <span>{t("Compare two places to see what they share and how they differ.")}</span>
              <button
                className="field-text-button"
                onClick={() => update({ place: shown.id, vs: shown.id === "is" ? "uk" : "is" })}
              >
                {shown.id === "is"
                  ? t("Compare with the United Kingdom")
                  : t("Compare with Iceland")}{" "}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          {shown && (
            <>
              <div className="atlas-map-controls">
                <span>
                  <MapPin size={16} aria-hidden="true" />{" "}
                  {vs
                    ? t("Maps share the same zoom and basemap.")
                    : t("Showing one place. Pick a second place to compare.")}
                </span>
                <div className="field-actions">
                  <label className="field-inline-label">
                    {t("View")}
                    <select
                      aria-label={t("Map view")}
                      value={baseMap}
                      onChange={(e) => setBaseMap(e.target.value as "vector" | "relief")}
                    >
                      <option value="vector">{t("Places")}</option>
                      <option value="relief">{t("Relief")}</option>
                    </select>
                  </label>
                  <label className="field-inline-label">
                    {t("Scale")}
                    <select
                      aria-label={t("Shared map scale")}
                      value={
                        Math.abs(zoom - 3) < 0.02
                          ? "3"
                          : Math.abs(zoom - 5) < 0.02
                            ? "5"
                            : Math.abs(zoom - 7) < 0.02
                              ? "7"
                              : "custom"
                      }
                      onChange={(e) =>
                        e.target.value !== "custom" && setZoom(Number(e.target.value))
                      }
                    >
                      <option value="3">{t("Wider region")}</option>
                      <option value="5">{t("Region")}</option>
                      <option value="7">{t("Local")}</option>
                      <option value="custom" disabled>
                        {t("Custom zoom")}
                      </option>
                    </select>
                  </label>
                </div>
              </div>
              <div className={`atlas-place-panels ${vs ? "atlas-place-panels--compare" : ""}`}>
                {/* Stable keys keep one map per panel alive and fly it to the next place:
                    creating a new WebGL map for every card ran phones out of memory. */}
                <PlaceCard
                  key="a"
                  p={shown}
                  label={vs ? "A" : undefined}
                  zoom={zoom}
                  onZoom={syncZoom}
                  baseMap={baseMap}
                  showPhoto={!vs || !!atlasPhoto(vs)}
                />
                {vs && (
                  <PlaceCard
                    key="b"
                    p={vs}
                    label="B"
                    zoom={zoom}
                    onZoom={syncZoom}
                    baseMap={baseMap}
                    showPhoto={!!atlasPhoto(shown)}
                  />
                )}
              </div>
            </>
          )}
          {shown && vs && (
            <div className="atlas-reading-question">
              <h2>{t("What explains the difference?")}</h2>
              <p>
                {t(
                  "Compare the climate labels first, then look for evidence of the processes below. Which differences could latitude explain, and which need geology or relief?",
                )}
              </p>
            </div>
          )}
        </section>
      </div>
      <details className="field-methods">
        <summary>{t("About the climate and map data")}</summary>
        <p>
          {t(
            "Climate labels describe the marked reference point using the 1991–2020 Köppen–Geiger classification; climate can vary greatly within the surrounding country or region. Tectonic labels identify regional teaching examples.",
          )}
        </p>
        <p>
          <a href="https://www.gloh2o.org/koppen/" target="_blank" rel="noreferrer">
            {t("Beck et al. climate data (CC BY 4.0)")}
          </a>{" "}
          {t("and")}{" "}
          <a href="https://github.com/fraxen/tectonicplates" target="_blank" rel="noreferrer">
            {t("Bird’s PB2002 plate model")}
          </a>{" "}
          {t("provide the scientific context.")}
        </p>
      </details>
    </main>
  );
}
function PlaceCard({
  p,
  label,
  zoom,
  onZoom,
  baseMap,
  showPhoto,
}: {
  p: AtlasPlace;
  label?: string;
  zoom: number;
  onZoom: (zoom: number) => void;
  showPhoto: boolean;
  baseMap: "vector" | "relief";
}) {
  const t = useT();
  const lang = useLang();
  const pt = usePhotoText();
  const summary = useLabSummary();
  const photo = showPhoto ? atlasPhoto(p) : undefined,
    climate = atlasClimateDetail(p);
  const placeName = p.capital === "—" ? t("The marked location") : p.capital;
  // The climate family in words: "Tropical" in English, "tropical" inside a Spanish sentence.
  const family =
    lang === "es" ? t(CLIMATE_LABEL[atlasClimate(p)]).replace(/^[A-E] /, "") : climateName(p);
  // A lab link shows the lab's own title in Spanish, or this place's wording for it.
  const labLabel = (slug: string, label: string) => {
    const lab = LAB_BY_SLUG[slug];
    return lab && label === lab.title ? summary(lab).title : t(label);
  };
  // Only labs that fit this place: no generic filler to make up a count.
  const processes = atlasLabs(p).filter((l) => l.slug !== "climate-types");
  const cards = [
    {
      slug: "climate-types",
      label: t("Climate at the reference point"),
      note: climate?.code
        ? t(
            "{place} is classified as {code} in the {family} climate family. See how temperature and rainfall set it apart.",
            { place: placeName, code: climate.code, family: family.toLowerCase() },
          )
        : t(
            "Explore how long-term temperature and rainfall patterns distinguish climate families around the world.",
          ),
    },
    ...processes.slice(0, 3).map((l) => ({
      ...l,
      label: labLabel(l.slug, l.label),
      note: PROCESS_NOTES[l.slug]
        ? t(PROCESS_NOTES[l.slug])
        : t("Explore {lab} in 3D, then look back at the landscape for signs of it.", {
            lab: labLabel(l.slug, l.label).toLowerCase(),
          }),
    })),
  ];
  return (
    <article className="atlas-place-card">
      <div className="atlas-place-heading">
        <p className="section-label">
          {label && (
            <span className={`field-letter ${label === "B" ? "field-letter--b" : ""}`}>
              {label}
            </span>
          )}
          {t(atlasPlaceLabel(p))}
        </p>
        <h2>{p.name}</h2>
        <p className="atlas-reference">
          <MapPin size={15} aria-hidden="true" />{" "}
          {p.capital === "—" ? t("Teaching location") : p.capital}
          <span>{fmtLatLon(p.lat, p.lon, 2, lang)}</span>
        </p>
        <div className="atlas-badges">
          <span>
            {t("{climate} climate", { climate: family })}
            {climate?.code ? ` (${climate.code})` : ""}
          </span>
          <span>
            {atlasTectonics(p)
              .map((k) => t(TECTONIC_LABEL[k]))
              .join(" / ")}
          </span>
        </div>
      </div>
      {photo && (
        <figure className="atlas-landscape">
          <ZoomableImage
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            className="atlas-landscape-image"
            sizes="(min-width: 1024px) 900px, 100vw"
            describedBy={`atlas-photo-${p.id}`}
          />
          <figcaption id={`atlas-photo-${p.id}`} lang={pt.lang(photo.caption)}>
            {pt.photo(photo.caption)}
          </figcaption>
        </figure>
      )}
      <div className={`atlas-map-frame ${photo ? "" : "atlas-map-frame--hero"}`}>
        <LibreMap
          center={[p.lon, p.lat]}
          zoom={zoom}
          marker={[p.lon, p.lat]}
          markerContent={<MapDot />}
          onViewChange={(view) => onZoom(view.zoom)}
          baseMap={baseMap}
          label={t("{place} reference point map", { place: p.name })}
          className="atlas-place-map"
        />
      </div>
      <div className="atlas-evidence-heading">
        <p className="section-label">{t("Read the evidence")}</p>
        <p>{t("Take an observation into a 3D lab.")}</p>
      </div>
      <div className="atlas-evidence-grid">
        {cards.map((card, index) => (
          <Link
            key={card.slug}
            to="/lab/$slug"
            params={{ slug: card.slug }}
            className="atlas-evidence-card"
          >
            <span className="atlas-evidence-number">0{index + 1}</span>
            <h3>{card.label}</h3>
            <p>{card.note}</p>
            <span className="atlas-evidence-link">
              {t("Explore the model")} <ArrowRight size={16} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
      <Link to="/tools/live-weather" className="atlas-weather-link">
        {t("Compare today’s weather")} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}
