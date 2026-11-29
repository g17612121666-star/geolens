import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { GLOSSARY, type GlossaryEntry } from "@/lib/glossary-data";
import { LABS, REALMS, useLabSummary } from "@/lib/labs/catalog";
import { headFor } from "@/lib/seo";
import { Figure } from "@/components/figure";
import { termFigure } from "@/lib/figures";
import { SpeakButton } from "@/components/speak-button";
import { buildIndex, searchIndex, stemEs } from "@/lib/site-search";
import { useLang, useT } from "@/lib/i18n";
import { useSpanishContent } from "@/lib/spanish-content";
import { usePhotoText } from "@/lib/photos-es";

type GlossarySearch = { q?: string; letter?: string; realm?: string; term?: string };
export const Route = createFileRoute("/glossary")({
  component: Glossary,
  validateSearch: (s: Record<string, unknown>): GlossarySearch =>
    Object.fromEntries(
      ["q", "letter", "realm", "term"]
        .filter((k) => typeof s[k] === "string")
        .map((k) => [k, s[k]]),
    ),
  head: () =>
    headFor({
      title: "Glossary",
      description:
        "Earth science terms with real observations and related labs. Search, read or practice recall.",
      path: "/glossary",
    }),
});
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const key = (s: string) => fold(s).replace(/[^a-z0-9]+/g, "-");
const related = (g: GlossaryEntry) =>
  LABS.filter(
    (l) =>
      l.slug === g.lab ||
      l.glossary.some(
        (t) => fold(t.term) === fold(g.term) || (t.exam && fold(t.exam) === fold(g.term)),
      ),
  );
const button =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 py-2 text-sm hover:bg-white/10 disabled:opacity-40";
const field = "h-12 w-full rounded-xl border border-white/15 bg-basalt px-4 text-chalk";
const PAGE_SIZE = 12;
const loadSpanish = () =>
  import("virtual:lab-glossary-es") as Promise<{
    default: Record<string, { term: string; def: string }>;
  }>;
/** A glossary entry as shown: `term` stays the English key for links and progress. */
type Shown = GlossaryEntry & { name: string; related: typeof LABS };
function Glossary() {
  const t = useT();
  const lang = useLang();
  const summary = useLabSummary();
  const spanish = useSpanishContent(loadSpanish);
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  const resultsRef = useRef<HTMLDivElement>(null);
  const q = search.q ?? "",
    letter = search.letter ?? "all",
    realm = search.realm ?? "all";
  const [page, setPage] = useState(0),
    [revision, setRevision] = useState(false),
    [index, setIndex] = useState(0),
    [revealed, setRevealed] = useState(false),
    [known, setKnown] = useState<string[]>([]),
    [storageReady, setStorageReady] = useState(false),
    [onlyPractice, setOnlyPractice] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      const v = JSON.parse(
        localStorage.getItem("geolens-glossary-known-v1") ??
          localStorage.getItem("terralens-glossary-known-v1") ??
          "[]",
      );
      if (Array.isArray(v))
        setKnown(v.filter((x) => typeof x === "string" && GLOSSARY.some((g) => key(g.term) === x)));
    } catch {}
    setStorageReady(true);
  }, []);
  useEffect(() => {
    if (storageReady)
      try {
        localStorage.setItem("geolens-glossary-known-v1", JSON.stringify(known));
      } catch {
        setNotice(
          t(
            "Progress cannot be saved in this browser. Recall practice still works for this visit.",
          ),
        );
      }
  }, [known, storageReady, t]);
  useEffect(() => {
    setPage(0);
    setIndex(0);
    setRevealed(false);
  }, [q, letter, realm, onlyPractice]);
  function update(changes: Partial<GlossarySearch>) {
    void navigate({ search: (prev) => ({ ...prev, ...changes }), replace: true });
  }
  // In Spanish, each term shows its Spanish name and definition (exam wording is for England's
  // exams, so it is left out) and the list follows Spanish alphabetical order.
  const all = useMemo((): Shown[] => {
    const es = spanish
      ? new Map(Object.entries(spanish).map(([k, v]) => [k.toLowerCase(), v]))
      : null;
    const entries = GLOSSARY.map((g) => {
      const s = es?.get(g.term.toLowerCase());
      const labs = related(g).map(summary);
      return s
        ? { ...g, name: s.term, def: s.def, exam: undefined, related: labs }
        : { ...g, name: g.term, related: labs };
    });
    return es ? entries.sort((a, b) => a.name.localeCompare(b.name, "es")) : entries;
  }, [spanish, summary]);
  // Term names first, then exam wording, definitions and the labs that use the word.
  const searchable = useMemo(
    () =>
      buildIndex(
        all,
        (g) => [
          { text: g.name, weight: 6 },
          { text: g.exam ?? (spanish ? g.term : ""), weight: 4 },
          { text: g.def, weight: 2 },
          { text: g.related.map((l) => l.title).join(" "), weight: 1 },
        ],
        spanish ? stemEs : undefined,
      ),
    [all, spanish],
  );
  const list = useMemo(() => {
    const needle = q.trim();
    return (needle ? searchIndex(searchable, needle) : all).filter(
      (g) =>
        (needle || letter === "all" || fold(g.name).charAt(0).toUpperCase() === letter) &&
        (realm === "all" || g.related.some((l) => l.realm === realm)) &&
        (!onlyPractice || !known.includes(key(g.term))),
    );
  }, [all, searchable, q, letter, realm, onlyPractice, known]);
  const selected = all.find((g) => fold(g.term) === fold(search.term ?? ""));
  const current = list[index % Math.max(1, list.length)];
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE)),
    safePage = Math.min(page, pages - 1);
  function changePage(next: number) {
    setPage(Math.max(0, Math.min(pages - 1, next)));
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  async function share(term?: string) {
    const url = new URL(window.location.href);
    if (term) url.searchParams.set("term", term);
    try {
      await navigator.clipboard.writeText(url.toString());
      setNotice(t("Glossary link copied."));
    } catch {
      if (term) update({ term });
      setNotice(t("Copy the link from the address bar to share this view."));
    }
  }
  function mark(remembered: boolean) {
    if (!current) return;
    const id = key(current.term);
    setKnown((v) => (remembered ? [...new Set([...v, id])] : v.filter((k) => k !== id)));
    if (!onlyPractice || !remembered) setIndex((i) => (i + 1) % Math.max(1, list.length));
    setRevealed(false);
  }
  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-24 pt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">{t("Glossary")}</h1>
          <p className="mt-2 text-mist">
            {t("{count} terms used in the labs, each with a plain definition.", {
              count: GLOSSARY.length,
            })}
          </p>
        </div>
        <button
          className={`${button} ${revision ? "bg-glacier/15 text-glacier" : ""}`}
          aria-pressed={revision}
          onClick={() => {
            setRevision((v) => !v);
            setRevealed(false);
            update({ term: undefined });
          }}
        >
          {revision ? t("Return to reading") : t("Practice recall")}
        </button>
      </div>
      <p className="mt-4 max-w-3xl text-mist">
        {t(
          "Find a term from the labs, understand the process behind it, and see how it appears in the landscape. Each entry connects an explanation with a real observation and a model you can explore.",
        )}
      </p>
      <p role="status" className="mt-2 text-sm text-glacier">
        {notice}
      </p>
      {selected ? (
        <section className="mt-6">
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => update({ term: undefined })}>
              {t("← Back to results")}
            </button>
            <button className={button} onClick={() => share(selected.term)}>
              {t("Share this term")}
            </button>
          </div>
          <article className="mt-5 grid gap-6 rounded-2xl border border-white/10 bg-white/[.025] p-5 md:grid-cols-2">
            <div>
              <p className="section-label">{t("Term")}</p>
              <div className="mt-3 flex items-center gap-3">
                <h2 className="font-display text-4xl">{selected.name}</h2>
                <SpeakButton
                  text={`${selected.name}. ${selected.def}`}
                  label={t("Read {term} and its definition aloud", { term: selected.name })}
                  lang={lang}
                  showLabel
                />
              </div>
              {selected.exam && (
                <p className="mt-2 text-sm text-glacier">
                  {t("Also written: ")}
                  {selected.exam}
                </p>
              )}
              <Definition entry={selected} />
              <LabLinks labs={selected.related} />
              <button
                className={`${button} mt-5`}
                onClick={() =>
                  setKnown((v) =>
                    v.includes(key(selected.term))
                      ? v.filter((k) => k !== key(selected.term))
                      : [...v, key(selected.term)],
                  )
                }
              >
                {known.includes(key(selected.term))
                  ? t("Marked understood · practice again")
                  : t("Mark understood")}
              </button>
            </div>
            <div>
              {termFigure(selected.term) && <Figure {...termFigure(selected.term)!} caption="" />}
            </div>
          </article>
        </section>
      ) : (
        <>
          {search.term && (
            <p className="mt-3 text-sm text-mist">
              {t("That term link is not recognized. Search the glossary below.")}
            </p>
          )}
          <section
            aria-label={t("Find terms")}
            className="mt-6 rounded-2xl border border-white/10 p-5"
          >
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
              <label>
                <span className="mb-2 block text-sm text-mist">
                  {t("Search terms and definitions")}
                </span>
                <input
                  className={field}
                  value={q}
                  placeholder={t("Cirque, arete, terminator…")}
                  onChange={(e) => update({ q: e.target.value || undefined })}
                />
              </label>
              <label>
                <span className="mb-2 block text-sm text-mist">{t("Subject")}</span>
                <select
                  className={field}
                  value={realm}
                  onChange={(e) => update({ realm: e.target.value })}
                >
                  <option value="all">{t("All subjects")}</option>
                  {REALMS.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {t(r.title)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <nav aria-label={t("A to Z")} className="mt-4 flex flex-wrap gap-1">
              {["all", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((L) => {
                const present =
                  L === "all" || all.some((g) => fold(g.name).charAt(0).toUpperCase() === L);
                return (
                  <button
                    key={L}
                    className={`${button} ${L === "all" ? "" : "!w-11 !px-0"} ${!q && letter === L ? "bg-glacier/15 text-glacier" : ""}`}
                    disabled={!present}
                    aria-pressed={!q && letter === L}
                    onClick={() => update({ q: undefined, letter: L })}
                  >
                    {L === "all" ? t("All") : L}
                  </button>
                );
              })}
            </nav>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={onlyPractice}
                  onChange={(e) => setOnlyPractice(e.target.checked)}
                />
                {t("Needs practice")}
              </label>
              <p className="text-mist">
                {t("{known} / {total} marked understood · saved on this device", {
                  known: known.length,
                  total: GLOSSARY.length,
                })}
              </p>
              <button
                className="min-h-11 text-mist underline"
                onClick={() => {
                  update({ q: undefined, letter: undefined, realm: undefined });
                  setOnlyPractice(false);
                }}
              >
                {t("Clear filters")}
              </button>
            </div>
          </section>
          <div
            ref={resultsRef}
            tabIndex={-1}
            aria-label={t("Glossary results")}
            className="mt-5 scroll-mt-20 flex flex-wrap items-center justify-between gap-3 outline-none"
          >
            <p role="status" className="font-mono text-sm text-mist">
              {t("{count} matching terms", { count: list.length })}
              {revision ? t(" · recall mode") : ""}
            </p>
            <button className={button} onClick={() => share()}>
              {t("Share these results")}
            </button>
          </div>
          {!list.length ? (
            <div className="mt-5 rounded-2xl border border-white/10 p-8">
              <h2 className="font-display text-2xl">{t("No terms in this selection.")}</h2>
              <p className="mt-3 text-mist">
                {t("Try another spelling, choose All subjects or turn off “Needs practice”.")}
              </p>
            </div>
          ) : revision && current ? (
            <section
              aria-label={t("Recall card")}
              className="mx-auto mt-6 max-w-3xl rounded-2xl border border-white/10 bg-white/[.025] p-6"
            >
              <p className="font-mono text-xs text-glacier">
                {t("Recall {n} / {total}", { n: (index % list.length) + 1, total: list.length })}
              </p>
              <h2 className="mt-4 font-display text-4xl">{current.name}</h2>
              <p className="mt-4 text-mist">
                {t("Explain it out loud, and name one process or observation that sets it apart.")}
              </p>
              {revealed ? (
                <>
                  <Definition entry={current} />
                  {termFigure(current.term) && (
                    <Figure {...termFigure(current.term)!} caption="" className="mt-5" />
                  )}
                  <LabLinks labs={current.related} />
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      className={`${button} border-glacier/30 bg-glacier/10 text-glacier`}
                      onClick={() => mark(true)}
                    >
                      {t("Got it · next")}
                    </button>
                    <button className={button} onClick={() => mark(false)}>
                      {t("Practice again · next")}
                    </button>
                  </div>
                </>
              ) : (
                <button
                  className={`${button} mt-6 bg-glacier/15 text-glacier`}
                  onClick={() => setRevealed(true)}
                >
                  {t("Reveal definition and observation")}
                </button>
              )}
              <p className="mt-4 text-xs text-mist">
                {t("A self-check for review, not a scored test. No account needed.")}
              </p>
            </section>
          ) : (
            <>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {list.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map((g) => (
                  <article
                    key={g.term}
                    className="rounded-2xl border border-white/10 bg-white/[.02] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-2xl">
                        <Link
                          to="/glossary"
                          search={{ ...search, term: g.term }}
                          className="hover:text-glacier"
                        >
                          {g.name}
                        </Link>
                      </h2>
                      <span className="flex items-center gap-2">
                        {known.includes(key(g.term)) && (
                          <span className="text-xs text-glacier">{t("Understood")}</span>
                        )}
                        <SpeakButton
                          text={g.name}
                          label={t("Say {term}", { term: g.name })}
                          lang={lang}
                          className="-mr-2 -mt-2"
                        />
                      </span>
                    </div>
                    {g.exam && <p className="mt-1 text-xs text-glacier">{g.exam}</p>}
                    <Definition entry={g} />
                    {termFigure(g.term) && (
                      <Figure {...termFigure(g.term)!} caption="" className="mt-4" />
                    )}
                    <LabLinks labs={g.related} />
                    <Link
                      to="/glossary"
                      search={{ ...search, term: g.term }}
                      className={`${button} mt-4`}
                    >
                      {t("Read and share term →")}
                    </Link>
                  </article>
                ))}
              </div>
              <nav
                aria-label={t("Glossary pages")}
                className="mt-6 flex items-center justify-center gap-4"
              >
                <button
                  className={button}
                  disabled={safePage === 0}
                  onClick={() => changePage(safePage - 1)}
                >
                  {t("Previous")}
                </button>
                <p className="text-sm text-mist">
                  {t("Page {n} / {total}", { n: safePage + 1, total: pages })}
                </p>
                <button
                  className={button}
                  disabled={safePage + 1 >= pages}
                  onClick={() => changePage(safePage + 1)}
                >
                  {t("Next")}
                </button>
              </nav>
            </>
          )}
        </>
      )}
      <p className="mt-8 text-xs leading-6 text-mist">
        {t("Explore further with ")}
        <a
          className="text-ice underline"
          href="https://www.usgs.gov/water-science-school/science/water-science-glossary"
        >
          {t("USGS water glossary")}
        </a>{" "}
        ·{" "}
        <a
          className="text-ice underline"
          href="https://www.usgs.gov/glossary/volcano-hazards-program-glossary"
        >
          {t("USGS volcano glossary")}
        </a>{" "}
        ·{" "}
        <a
          className="text-ice underline"
          href="https://www.nps.gov/glac/learn/nature/glacial-geology.htm"
        >
          {t("NPS glacial geology")}
        </a>{" "}
        ·{" "}
        <a className="text-ice underline" href="https://science.nasa.gov/earth/facts/">
          {t("NASA Earth facts")}
        </a>
        {t(". Photograph acknowledgements are collected on the Image credits page.")}
      </p>
    </main>
  );
}
function LabLinks({ labs }: { labs: typeof LABS }) {
  const t = useT();
  return (
    <div className="mt-5">
      <h3 className="section-label">{t("Related labs")}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {labs.map((l) => (
          <Link
            key={l.slug}
            to="/lab/$slug"
            params={{ slug: l.slug }}
            className={`${button} text-ice`}
          >
            {l.title} →
          </Link>
        ))}
      </div>
    </div>
  );
}

function Definition({ entry }: { entry: GlossaryEntry }) {
  const t = useT();
  const pt = usePhotoText();
  return (
    <div className="mt-4 space-y-4">
      <p className="text-base leading-7 text-chalk/90">{entry.def}</p>
      {entry.observation && (
        <div className="border-l-2 border-glacier/30 pl-4">
          <h3 className="text-sm font-medium text-glacier">{t("What to look for")}</h3>
          <p className="mt-2 text-sm leading-6 text-mist" lang={pt.lang(entry.observation)}>
            {pt.photo(entry.observation)}
          </p>
        </div>
      )}
    </div>
  );
}
