import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Bookmark, Search } from "lucide-react";
import { useSavedLabs } from "@/lib/student-work";
import { LABS, REALMS, useLabSummary, useSpanishLabIndex } from "@/lib/labs/catalog";
import { useCaseSummary, useSpanishCaseIndex } from "@/lib/cases-es";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import {
  CASE_SUMMARIES as CASES,
  CASE_SUMMARIES_BY_REGION as CASES_BY_REGION,
  REGIONS,
} from "@/lib/case-index";
import { caseCard } from "@/lib/photo-cards";
import { LabThumb } from "@/components/lab-thumb";
import { ProgressImage } from "@/components/progress-media";
import { buildIndex, searchIndex, stemEs } from "@/lib/site-search";
import { msg, useLang, useT } from "@/lib/i18n";
import { headFor } from "@/lib/seo";
import { useQuizScores } from "@/lib/quiz-progress";

const ANSWER_KEYS = Object.fromEntries(LABS.map((l) => [l.slug, l.answers]));
type ExploreKey = "kind" | "q" | "realm" | "stage" | "collection" | "region" | "saved";
type ExploreSearch = Partial<Record<ExploreKey, string>>;
const EXPLORE_KEYS: ExploreKey[] = ["kind", "q", "realm", "stage", "collection", "region", "saved"];
/** The curriculum filter option for labs tagged with a Texas TEKS expectation. */
const TEXAS = "Texas TEKS";
export const Route = createFileRoute("/explore")({
  component: Explore,
  // Filters live in the address, so Back, reload and shared links keep them.
  validateSearch: (s: Record<string, unknown>): ExploreSearch =>
    Object.fromEntries(
      EXPLORE_KEYS.filter((k) => typeof s[k] === "string" && s[k]).map((k) => [k, s[k]]),
    ),
  head: () =>
    headFor({
      title: "Explore the labs",
      description: "Explore interactive 3D Earth science models and classroom sequences by topic.",
      path: "/explore",
    }),
});
const SHIPPED = LABS.filter((l) => LAB_SCENES[l.slug] && isListed(l.slug));
const COLLECTIONS = [
  {
    id: "landscapes",
    title: msg("How landscapes change"),
    description: msg("Read the terrain, follow a river, then explore the work of waves and ice."),
    labs: ["contours", "rivers", "coasts", "glaciers", "mass-movement", "periglacial"],
  },
  {
    id: "hazards",
    title: msg("Why natural hazards happen"),
    description: msg(
      "Start with moving plates, then investigate the processes behind earthquakes, volcanoes and other hazards.",
    ),
    labs: [
      "plate-boundaries",
      "earthquakes",
      "volcanoes",
      "tsunami",
      "tropical-cyclone",
      "storm-surge",
    ],
  },
  {
    id: "water",
    title: msg("Follow water through a system"),
    description: msg("Connect the water cycle to catchments, river flow and groundwater."),
    labs: [
      "water-cycle",
      "drainage-basin",
      "hydrograph",
      "river-hydrology",
      "groundwater",
      "carbon-cycle",
    ],
  },
  {
    id: "space",
    title: msg("Earth, Sun and Moon"),
    description: msg("Use rotation, tilt and orbital motion to explain patterns in the sky."),
    labs: ["rotation", "seasons", "solar-altitude", "moon-phases", "eclipses", "tides"],
  },
];
const field = "min-h-11 rounded-xl border border-white/20 bg-basalt px-3 text-sm text-chalk";
const LAB_INDEX = buildIndex(SHIPPED, (l) => [
  { text: l.title, weight: 6 },
  { text: `${l.hook} ${l.objective}`, weight: 3 },
  { text: l.glossary.map((g) => g.term).join(" "), weight: 2 },
]);
const CASE_INDEX = buildIndex(CASES_BY_REGION, (c) => [
  { text: c.title, weight: 6 },
  { text: c.place, weight: 4 },
  { text: c.lede, weight: 2 },
]);
function Explore() {
  const t = useT();
  const lang = useLang();
  const summary = useLabSummary();
  const spanish = useSpanishLabIndex();
  // Spanish readers search the Spanish titles, summaries and terms, and the English titles too.
  const labIndex = useMemo(
    () =>
      spanish
        ? buildIndex(
            SHIPPED,
            (l) => {
              const es = spanish[l.slug];
              return es
                ? [
                    { text: es.title, weight: 6 },
                    { text: `${es.hook} ${es.objective}`, weight: 3 },
                    { text: es.terms.join(" "), weight: 2 },
                    { text: l.title, weight: 1 },
                  ]
                : [{ text: l.title, weight: 6 }];
            },
            stemEs,
          )
        : LAB_INDEX,
    [spanish],
  );
  const caseSummary = useCaseSummary();
  const spanishCases = useSpanishCaseIndex();
  const caseIndex = useMemo(
    () =>
      spanishCases
        ? buildIndex(
            CASES_BY_REGION.map(caseSummary),
            (c) => [
              { text: c.title, weight: 6 },
              { text: c.place, weight: 4 },
              { text: c.lede, weight: 2 },
            ],
            stemEs,
          )
        : CASE_INDEX,
    [spanishCases, caseSummary],
  );
  const scores = useQuizScores(ANSWER_KEYS);
  const { saved: savedSlugs, has: isSaved } = useSavedLabs();
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  const kind: "labs" | "cases" = search.kind === "cases" ? "cases" : "labs",
    query = search.q ?? "",
    realm = search.realm ?? "all",
    stage = search.stage ?? "all",
    collection = search.collection ?? "all",
    region = search.region ?? "all",
    onlySaved = search.saved === "1";
  // Defaults ("all", "labs", empty) are left out of the address.
  function update(changes: ExploreSearch) {
    void navigate({
      search: (prev) =>
        Object.fromEntries(
          Object.entries({ ...prev, ...changes }).filter(
            ([k, v]) => v && v !== "all" && !(k === "kind" && v === "labs"),
          ),
        ),
      replace: true,
    });
  }
  const selected = COLLECTIONS.find((c) => c.id === collection);
  const needle = query.trim();
  const list = useMemo(() => {
    // With a query, the best matches come first; otherwise the collection's order or A–Z.
    const pool = needle
      ? searchIndex(labIndex, needle)
      : [...SHIPPED].sort((a, b) =>
          selected
            ? selected.labs.indexOf(a.slug) - selected.labs.indexOf(b.slug)
            : summary(a).title.localeCompare(summary(b).title, lang),
        );
    return pool.filter(
      (l) =>
        (realm === "all" || realm === l.realm) &&
        (stage === "all" ||
          (stage === TEXAS
            ? l.standards.some((id) => id.startsWith("TEKS "))
            : l.ages.some((age) => age === stage))) &&
        (!selected || selected.labs.includes(l.slug)) &&
        (!onlySaved || savedSlugs.includes(l.slug)),
    );
  }, [realm, stage, selected, onlySaved, savedSlugs, needle, labIndex, summary, lang]);
  const cases = (needle ? searchIndex(caseIndex, needle) : CASES_BY_REGION.map(caseSummary)).filter(
    (c) => region === "all" || region === c.region,
  );
  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-16 pt-24">
      <div className="grid gap-5 border-b border-white/10 pb-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="font-display text-5xl md:text-6xl">{t("Labs and case studies")}</h1>
        </div>
        <p className="self-end text-lg leading-8 text-mist">
          {t(
            "Find a lab by subject, curriculum or topic, or switch to case studies of real places. Every lab is free to use in class or on your own.",
          )}
        </p>
      </div>
      <div
        className="mt-6 inline-flex gap-1 rounded-full bg-basalt p-1"
        role="tablist"
        aria-label={t("Explore collection")}
      >
        {(["labs", "cases"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={kind === k}
            onClick={() => update({ kind: k })}
            className={
              "min-h-11 rounded-full px-5 font-medium transition-colors " +
              (kind === k
                ? "segment-on text-chalk shadow-[0_1px_3px_rgb(0_0_0/0.18)]"
                : "text-mist hover:text-chalk")
            }
          >
            {k === "labs" ? t("3D labs") : t("Case studies")}{" "}
            <span className="ml-2 text-sm">{k === "labs" ? SHIPPED.length : CASES.length}</span>
          </button>
        ))}
      </div>
      {kind === "labs" && (
        <div className="mt-7">
          <label className="section-label" htmlFor="collection">
            {t("Suggested teaching sequence")}
          </label>
          <select
            id="collection"
            value={collection}
            onChange={(e) => update({ collection: e.target.value, realm: "", stage: "", q: "" })}
            className={field + " mt-2 w-full sm:ml-4 sm:w-auto"}
          >
            <option value="all">{t("Browse all labs")}</option>
            {COLLECTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {t(c.title)}
              </option>
            ))}
          </select>
          {selected && (
            <p className="mt-3 max-w-2xl text-mist">
              {t(selected.description)} {t("The labs below follow this teaching order.")}
            </p>
          )}
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-1 basis-72">
          <span className="sr-only">{t("Search this collection")}</span>
          <Search size={18} className="absolute left-3 top-3.5 text-mist" />
          <input
            type="search"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder={t("Search a topic or place")}
            className={field + " w-full pl-10"}
          />
        </label>
        {kind === "labs" ? (
          <>
            <select
              aria-label={t("Subject")}
              value={realm}
              onChange={(e) => update({ realm: e.target.value })}
              className={field}
            >
              <option value="all">{t("All subjects")}</option>
              {REALMS.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {t(r.title)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("Curriculum")}
              value={stage}
              onChange={(e) => update({ stage: e.target.value })}
              className={field}
            >
              <option value="all">{t("All curricula")}</option>
              {["NGSS MS", "HS Earth Sci", "APES", TEXAS, "KS3", "GCSE", "A-level"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {(savedSlugs.length > 0 || onlySaved) && (
              <button
                type="button"
                aria-pressed={onlySaved}
                onClick={() => update({ saved: onlySaved ? "" : "1" })}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm transition-colors ${
                  onlySaved
                    ? "border-glacier/60 bg-glacier/15 text-glacier"
                    : "border-white/20 bg-basalt text-mist hover:text-chalk"
                }`}
              >
                <Bookmark aria-hidden className={`size-4 ${onlySaved ? "fill-current" : ""}`} />
                {t("Saved ({count})", { count: savedSlugs.length })}
              </button>
            )}
          </>
        ) : (
          <select
            aria-label={t("Region")}
            className={field}
            value={region}
            onChange={(e) => update({ region: e.target.value })}
          >
            <option value="all">{t("All regions")}</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {t(r)}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="my-6 flex flex-wrap items-center justify-between gap-4">
        <p role="status" className="text-sm text-mist">
          {kind === "labs"
            ? list.length === 1
              ? t("{count} lab", { count: 1 })
              : t("{count} labs", { count: list.length })
            : cases.length === 1
              ? t("{count} case study", { count: 1 })
              : t("{count} case studies", { count: cases.length })}
          {query ? t(" matching “{query}”", { query }) : ""}
        </p>
        {kind === "labs" &&
          list.length > 0 &&
          (() => {
            const done = list.filter((l) => Boolean(scores[l.slug])).length;
            if (done === 0) return null;
            return (
              <div className="flex items-center gap-3">
                <span className="text-xs text-mist">
                  {t("Progress: {done} of {total} labs checked", { done, total: list.length })}
                </span>
                <div
                  className="h-2 w-28 overflow-hidden rounded-full bg-white/10"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-glacier transition-all"
                    style={{ width: `${Math.round((done / list.length) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })()}
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {kind === "labs"
          ? list.map(summary).map((lab, i) => (
              <Link
                key={lab.slug}
                to="/lab/$slug"
                params={{ slug: lab.slug }}
                className="zoom-card group flex flex-col overflow-hidden rounded-[18px] border border-white/10 bg-basalt"
              >
                <div className="aspect-[4/3] overflow-hidden bg-trench">
                  <LabThumb slug={lab.slug} className="zoom-img" />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-glacier">
                      {selected ? i + 1 + ". " : ""}
                      {t(REALMS.find((r) => r.slug === lab.realm)?.title ?? "")}
                    </p>
                    {isSaved(lab.slug) && (
                      <Bookmark
                        aria-label={t("Saved")}
                        className="size-4 shrink-0 fill-glacier text-glacier"
                      />
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-3xl">{lab.title}</h2>
                  <p className="mt-3 flex-1 text-sm leading-7 text-mist">{lab.hook}</p>
                  {scores[lab.slug] && (
                    <p className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-mist">
                      {t("Your quiz score {correct}/{total}", {
                        correct: scores[lab.slug].correct,
                        total: scores[lab.slug].total,
                      })}
                    </p>
                  )}
                </div>
              </Link>
            ))
          : cases.map((c) => {
              const photo = caseCard(c.slug);
              return (
                <Link
                  key={c.slug}
                  to="/case/$slug"
                  params={{ slug: c.slug }}
                  className="zoom-card group flex flex-col overflow-hidden rounded-[18px] border border-white/10 bg-basalt"
                >
                  {photo && (
                    <span className="block overflow-hidden">
                      <ProgressImage
                        src={photo.src}
                        alt={photo.alt}
                        className="zoom-img aspect-[16/10] w-full object-cover"
                      />
                    </span>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-sm text-glacier">{t(c.region)}</p>
                    <h2 className="mt-2 font-display text-3xl">{c.title}</h2>
                    <p className="mt-3 flex-1 text-sm leading-7 text-mist">{c.lede}</p>
                  </div>
                </Link>
              );
            })}
      </div>
      {!(kind === "labs" ? list.length : cases.length) && (
        <div className="py-16 text-center">
          <p className="font-display text-2xl">{t("No matches for these filters.")}</p>
          <button
            className="mt-4 min-h-11 rounded-full bg-glacier px-6 text-basalt"
            onClick={() =>
              update({ q: "", realm: "", stage: "", collection: "", region: "", saved: "" })
            }
          >
            {t("Clear filters")}
          </button>
        </div>
      )}
    </main>
  );
}
