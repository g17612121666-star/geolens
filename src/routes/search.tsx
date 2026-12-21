import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { LAB_BY_SLUG, LABS, useLabSummary, useSpanishLabIndex } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { GLOSSARY } from "@/lib/glossary-data";
import { ATLAS } from "@/lib/atlas-data";
import { Button } from "@/components/ui/button";
import { headFor } from "@/lib/seo";
import { isListed } from "@/lib/labs/status";
import { TEACHER_ARTICLES, TEACHER_SCRIPTS } from "virtual:lab-search";
import { CASES_BY_REGION as CASES } from "@/lib/cases";

import { expandSearchNeedle } from "@/lib/search-aliases";
import { buildIndex, searchIndex, stemEs } from "@/lib/site-search";
import { msg, useT } from "@/lib/i18n";
import { useCaseSummary, useSpanishCaseIndex } from "@/lib/cases-es";
import { STANDARD_BY_ID, matchStandards, standardLabel } from "@/lib/labs/standards";
import { ngssUrl } from "@/lib/labs/ngss";
import { NgssDimensions } from "@/components/ngss-dimensions";
import { useSpanishContent } from "@/lib/spanish-content";

// A standard is found by its code ("HS-ESS2-6", "APES 4.7") or its title.
const standardSearchText = (id: string) =>
  `${standardLabel(id)} ${STANDARD_BY_ID[id]?.title ?? ""}`;

type SearchParams = { q?: string };

export const Route = createFileRoute("/search")({
  component: SearchPage,
  validateSearch: (s: Record<string, unknown>): SearchParams =>
    typeof s.q === "string" && s.q ? { q: s.q } : {},
  head: () =>
    headFor({
      title: "Search",
      description: "Find a Geolens lab, glossary term, atlas place, tool or teacher note.",
      path: "/search",
    }),
});

const SHIPPED = LABS.filter((l) => LAB_SCENES[l.slug] && isListed(l.slug));

const TOOL_HITS = [
  {
    to: "/tools/earth-motion" as const,
    title: msg("Earth-motion calculator"),
    hay: "declination noon altitude sunrise day length tilt analemma seasons",
    hayEs:
      "declinación mediodía altura del sol amanecer duración del día inclinación analema estaciones",
  },
  {
    to: "/tools/live-weather" as const,
    title: msg("Live weather"),
    hay: "national weather service nws open-meteo forecast temperature wind gusts pressure precipitation humidity",
    hayEs:
      "servicio meteorológico pronóstico temperatura viento ráfagas presión precipitación lluvia humedad clima",
  },
  {
    to: "/tools/map" as const,
    title: msg("World map studio"),
    hay: "relief rivers plates koppen climate graticule san andreas holderness",
    hayEs: "relieve ríos placas köppen clima retícula mapa batimetría san andrés",
  },
  {
    to: "/rocks" as const,
    title: msg("Rocks and minerals"),
    hay: "minerals rocks mohs hardness streak luster cleavage quartz feldspar mica calcite halite gypsum pyrite gold galena hematite magnetite diamond igneous sedimentary metamorphic granite basalt obsidian pumice sandstone shale limestone coal slate schist gneiss marble quartzite",
    hayEs:
      "minerales rocas escala de mohs dureza raya brillo exfoliación cuarzo feldespato mica calcita halita yeso pirita oro galena hematita magnetita diamante ígneas sedimentarias metamórficas granito basalto obsidiana pómez arenisca lutita caliza carbón pizarra esquisto gneis mármol cuarcita",
  },
  {
    to: "/tools/earthquakes" as const,
    title: msg("Live earthquakes"),
    hay: "usgs seismic quake magnitude depth subduction wadati benioff cross section ring of fire tremor plate boundary",
    hayEs:
      "usgs sismos terremotos magnitud profundidad subducción corte transversal cinturón de fuego placas",
  },
  {
    to: "/practice" as const,
    title: msg("Practice"),
    hay: "daily 5 quiz game where on earth landforms streak challenge review test",
    hayEs: "práctica diario 5 juego dónde en la tierra relieves racha reto repaso",
  },
  {
    to: "/atlas" as const,
    title: msg("Atlas"),
    hay: "countries us states california hawaii alaska japan iceland uk nations hong kong shanghai taiwan macau",
    hayEs:
      "países estados unidos california hawái alaska japón islandia reino unido naciones hong kong shanghái taiwán macao",
  },
];

/** Example searches, offered in the reader's language. */
const POPULAR = [msg("seasons"), msg("Grand Canyon"), msg("hurricanes"), msg("San Andreas")];

// Indexes are built once: titles first, then summaries, then body text.
const LAB_INDEX = buildIndex(SHIPPED, (l) => [
  { text: l.title, weight: 6 },
  { text: `${l.hook} ${l.objective}`, weight: 3 },
  {
    text: [
      l.realm,
      ...l.standards.map(standardSearchText),
      ...l.ages,
      ...l.glossary.map((g) => g.term),
    ].join(" "),
    weight: 2,
  },
  { text: TEACHER_SCRIPTS[l.slug] ?? "", weight: 1 },
]);
const TERM_INDEX = buildIndex(GLOSSARY, (g) => [
  { text: g.term, weight: 6 },
  { text: g.def, weight: 2 },
  { text: `${g.exam ?? ""} ${g.labTitle}`, weight: 1 },
]);
const PLACE_INDEX = buildIndex(ATLAS, (p) => [
  { text: p.name, weight: 6 },
  { text: [p.capital, ...(p.alias ?? [])].join(" "), weight: 4 },
  { text: [p.hook, ...(p.geo ?? [])].join(" "), weight: 1 },
]);
const TOOL_INDEX = buildIndex(TOOL_HITS, (t) => [
  { text: t.title, weight: 6 },
  { text: t.hay, weight: 2 },
]);
let toolIndexEs: typeof TOOL_INDEX | null = null;
const loadGlossaryEs = () =>
  import("virtual:lab-glossary-es") as Promise<{
    default: Record<string, { term: string; def: string }>;
  }>;
const CASE_INDEX = buildIndex(CASES, (c) => [
  { text: c.title, weight: 6 },
  { text: `${c.place} ${c.region}`, weight: 4 },
  { text: c.lede, weight: 2 },
  { text: c.body.join(" "), weight: 1 },
]);
let noteIndex: ReturnType<typeof buildNoteIndex> | null = null;
function buildNoteIndex() {
  return buildIndex(
    SHIPPED.map((l) => ({ lab: l, article: TEACHER_ARTICLES[l.slug] })),
    (n) => [
      { text: n.lab.title, weight: 6 },
      { text: `${n.article.title} ${n.article.kicker} ${n.lab.objective}`, weight: 3 },
      { text: n.article.sections.map((s) => s.paragraphs.join(" ")).join(" "), weight: 1 },
    ],
  );
}

function SearchPage() {
  const t = useT();
  const summary = useLabSummary();
  const spanish = useSpanishLabIndex();
  // Spanish readers search the Spanish lab titles, summaries and terms, and the English titles.
  const labIndex = useMemo(
    () =>
      spanish
        ? buildIndex(
            SHIPPED,
            (l) => {
              const es = spanish[l.slug];
              return [
                { text: es?.title ?? l.title, weight: 6 },
                { text: es ? `${es.hook} ${es.objective}` : "", weight: 3 },
                {
                  text: [...(es?.terms ?? []), ...l.standards.map(standardSearchText)].join(" "),
                  weight: 2,
                },
                { text: l.title, weight: 1 },
              ];
            },
            stemEs,
          )
        : LAB_INDEX,
    [spanish],
  );
  // Spanish readers see and search each glossary term's Spanish name and definition.
  const glossaryEs = useSpanishContent(loadGlossaryEs);
  const glossary = useMemo(() => {
    if (!glossaryEs) return GLOSSARY;
    const es = new Map(Object.entries(glossaryEs).map(([k, v]) => [k.toLowerCase(), v]));
    return GLOSSARY.map((g) => {
      const s = es.get(g.term.toLowerCase());
      return s ? { ...g, term: s.term, def: s.def, exam: undefined } : g;
    });
  }, [glossaryEs]);
  const termIndex = useMemo(
    () =>
      glossaryEs
        ? buildIndex(
            glossary,
            (g) => [
              { text: g.term, weight: 6 },
              { text: g.def, weight: 2 },
            ],
            stemEs,
          )
        : TERM_INDEX,
    [glossaryEs, glossary],
  );
  const caseSummary = useCaseSummary();
  const spanishCases = useSpanishCaseIndex();
  // Spanish readers search the Spanish case titles, places and summaries.
  const caseIndex = useMemo(
    () =>
      spanishCases
        ? buildIndex(
            CASES.map(caseSummary),
            (c) => [
              { text: c.title, weight: 6 },
              { text: `${c.place} ${t(c.region)}`, weight: 4 },
              { text: c.lede, weight: 2 },
            ],
            stemEs,
          )
        : CASE_INDEX,
    [spanishCases, caseSummary, t],
  );
  const toolIndex = useMemo(
    () =>
      spanish
        ? (toolIndexEs ??= buildIndex(
            TOOL_HITS,
            (tool) => [
              { text: t(tool.title), weight: 6 },
              { text: `${tool.hayEs} ${tool.title}`, weight: 2 },
            ],
            stemEs,
          ))
        : TOOL_INDEX,
    [spanish, t],
  );
  const initial = Route.useSearch().q ?? "";
  const [q, setQState] = useState(initial);
  const navigate = useNavigate({ from: "/search" });
  // Keep the query in the address, so a search can be shared or returned to with Back.
  const setQ = (value: string) => {
    setQState(value);
    void navigate({ search: value.trim() ? { q: value } : {}, replace: true });
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const needle = expandSearchNeedle(q);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || el?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A standard code ("MS-ESS2-2", "APES 4.1") lists exactly the labs tagged with it.
  const standards = useMemo(() => matchStandards(q), [q]);
  const labs = useMemo(
    () =>
      standards.length
        ? SHIPPED.filter((l) => l.standards.some((id) => standards.includes(id)))
        : needle
          ? searchIndex(labIndex, needle)
          : SHIPPED.filter((l) => ["seasons", "coasts", "hydrograph"].includes(l.slug)),
    [needle, standards, labIndex],
  );

  const terms = useMemo(
    () =>
      needle
        ? searchIndex(termIndex, needle)
        : glossary
            .filter((_, i) => /spit|stack|cirque|hydrograph|terminator/i.test(GLOSSARY[i].term))
            .slice(0, 8),
    [needle, termIndex, glossary],
  );

  const places = useMemo(
    () =>
      needle
        ? searchIndex(PLACE_INDEX, needle).slice(0, 12)
        : ATLAS.filter((p) =>
            /california|hawaii|alaska|japan|iceland/i.test(
              `${p.name} ${(p.alias ?? []).join(" ")}`,
            ),
          ),
    [needle],
  );

  const tools = useMemo(
    () => (needle ? searchIndex(toolIndex, needle) : TOOL_HITS),
    [needle, toolIndex],
  );

  const notes = useMemo(() => {
    if (!needle)
      return SHIPPED.filter((l) => ["seasons", "coasts", "earthquakes"].includes(l.slug)).map(
        (l) => ({ lab: l, article: TEACHER_ARTICLES[l.slug] }),
      );
    noteIndex ??= buildNoteIndex();
    return searchIndex(noteIndex, needle).slice(0, 10);
  }, [needle]);

  const caseHits = useMemo(
    () =>
      (needle
        ? searchIndex(caseIndex, needle).slice(0, 8)
        : CASES.filter((c) =>
            /grand canyon|san andreas|katrina|st\. helens/i.test(`${c.title} ${c.place}`),
          )
      ).map(caseSummary),
    [needle, caseIndex, caseSummary],
  );

  const empty =
    needle.length > 0 &&
    labs.length === 0 &&
    terms.length === 0 &&
    places.length === 0 &&
    tools.length === 0 &&
    notes.length === 0 &&
    caseHits.length === 0;

  return (
    <main id="main" className="mx-auto max-w-[900px] px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl text-chalk md:text-5xl">{t("Search")}</h1>
      <p className="mt-3 text-sm text-mist">
        {t(
          "Search labs, case studies, places, glossary terms and teacher notes, or type a standard such as MS-ESS2-2 or APES 4.1 to find the labs for it. Press / to focus the search box.",
        )}
      </p>
      <label className="relative mt-8 block">
        <span className="sr-only">{t("Search Geolens")}</span>
        <input
          ref={inputRef}
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Seasons, Grand Canyon, Coriolis, San Andreas…")}
          className="h-12 w-full rounded-[16px] border border-white/10 bg-white/6 px-4 pr-24 text-chalk placeholder:text-mist/70"
          suppressHydrationWarning
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 inline-flex h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-full px-3 font-mono text-[11px] text-mist hover:text-chalk"
          >
            {t("Clear")}
          </button>
        )}
      </label>

      {!needle && (
        <div className="mt-5 flex flex-wrap gap-2">
          {POPULAR.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setQ(t(p))}
              className="h-9 rounded-full border border-white/10 bg-white/6 px-3 text-sm text-chalk hover:bg-white/10"
            >
              {t(p)}
            </button>
          ))}
        </div>
      )}

      {empty ? (
        <div className="mt-16 max-w-lg">
          <h2 className="font-display text-2xl">{t("No results found.")}</h2>
          <p className="mt-3 text-mist">{t("Try a subject, landform or place name.")}</p>
          <Button asChild className="mt-6">
            <Link to="/explore">{t("Explore labs")}</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-12 space-y-12">
          {standards.length > 0 && <StandardsFound ids={standards} />}
          <section>
            <p className="section-label">
              {t("Labs")} · {labs.length}
            </p>
            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
              {labs
                .slice(0, standards.length ? labs.length : 16)
                .map(summary)
                .map((l) => (
                  <li key={l.slug}>
                    <Link
                      to="/lab/$slug"
                      params={{ slug: l.slug }}
                      className="flex flex-col gap-1 py-4 hover:text-glacier"
                    >
                      <span className="font-display text-xl text-chalk">{l.title}</span>
                      <span className="text-sm text-mist">{l.hook}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
          <section>
            <p className="section-label">
              {t("Terms")} · {terms.length}
            </p>
            <ul className="mt-4 space-y-4">
              {terms.slice(0, 12).map((g, i) => (
                <li key={`${g.term}-${g.lab}-${i}`}>
                  <p className="font-medium text-chalk">{g.term}</p>
                  <p className="text-sm text-mist">{g.def}</p>
                  <Link to="/glossary" className="text-sm text-ice hover:underline">
                    {t("Glossary")}
                  </Link>
                  {" · "}
                  <Link
                    to="/lab/$slug"
                    params={{ slug: g.lab }}
                    className="text-sm text-ice hover:underline"
                  >
                    {LAB_BY_SLUG[g.lab] ? summary(LAB_BY_SLUG[g.lab]).title : g.labTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <p className="section-label">
              {t("Places")} · {places.length}
            </p>
            <ul className="mt-4 space-y-3">
              {places.map((p) => (
                <li key={p.id}>
                  <Link to="/atlas" search={{ place: p.id }} className="hover:text-glacier">
                    <p className="font-display text-xl text-chalk">{p.name}</p>
                    <p className="text-sm text-mist">
                      {p.capital !== "—" ? t("Capital {city}. ", { city: p.capital }) : ""}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <p className="section-label">
              {t("Case studies")} · {caseHits.length}
            </p>
            <ul className="mt-4 space-y-2">
              {caseHits.map((c) => (
                <li key={c.slug}>
                  <Link to="/case/$slug" params={{ slug: c.slug }} className="hover:text-glacier">
                    <p className="font-display text-xl text-chalk">{c.title}</p>
                    <p className="text-sm text-mist">{c.place}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <p className="section-label">
              {t("Tools")} · {tools.length}
            </p>
            <ul className="mt-4 space-y-2">
              {tools.map((tool) => (
                <li key={tool.to}>
                  <Link to={tool.to} className="font-display text-xl text-chalk hover:text-glacier">
                    {t(tool.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <p className="section-label">
              {t("Teacher notes")} · {notes.length}
            </p>
            <ul className="mt-4 space-y-2">
              {notes.map((n) => (
                <li key={n.lab.slug}>
                  <Link
                    to="/teachers/$slug"
                    params={{ slug: n.lab.slug }}
                    className="hover:text-glacier"
                  >
                    <p className="font-display text-xl text-chalk">{summary(n.lab).title}</p>
                    <p className="text-sm text-mist">{t(n.article.kicker)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}

/** The standard (or NGSS group) a search named, with its dimensions and where to read more. */
function StandardsFound({ ids }: { ids: string[] }) {
  const t = useT();
  return (
    <section aria-label={t("Standards")} className="border-l-2 border-glacier pl-4">
      <ul className="space-y-3">
        {ids.map((id) => {
          const url = ngssUrl(id);
          return (
            <li key={id}>
              <p>
                <span lang="en" className="font-mono text-glacier">
                  {standardLabel(id)}
                </span>
                {STANDARD_BY_ID[id]?.title && (
                  <span className="text-chalk"> · {t(STANDARD_BY_ID[id].title)}</span>
                )}
              </p>
              {ids.length === 1 && <NgssDimensions id={id} className="mt-1" />}
              {ids.length === 1 && url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-ice underline underline-offset-4"
                >
                  {t("Full expectation on nextgenscience.org")}
                  <span className="sr-only">{t(" (opens in a new tab)")}</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm">
        <Link to="/teachers/standards" className="text-ice underline underline-offset-4">
          {t("Every lab by standard")}
        </Link>
      </p>
    </section>
  );
}
