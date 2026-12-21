import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { LABS, REALMS, useLabSummary, useSpanishLabIndex } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { headFor } from "@/lib/seo";
import {
  FRAMEWORK_BY_ID,
  STANDARD_BY_ID,
  byFramework,
  sortStandards,
  standardLabel,
  type FrameworkId,
} from "@/lib/labs/standards";
import { buildIndex, searchIndex, stemEs } from "@/lib/site-search";
import { LESSON_PHASES, lessonLink } from "@/lib/teachers/workflow";
import { labThumbSrc, labThumbSrcSet } from "@/lib/lab-thumbs";
import { CARD_SIZES } from "@/lib/responsive-image";
import { useT } from "@/lib/i18n";

type TeacherSearch = {
  q?: string;
  realm?: string;
  age?: string;
  framework?: string;
  standard?: string;
};
export const Route = createFileRoute("/teachers/")({
  component: TeachersIndex,
  validateSearch: (s: Record<string, unknown>): TeacherSearch =>
    Object.fromEntries(
      ["q", "realm", "age", "framework", "standard"]
        .filter((k) => typeof s[k] === "string")
        .map((k) => [k, s[k]]),
    ),
  head: () =>
    headFor({
      title: "Teachers",
      description: "Free illustrated lesson notes and 3D models for teachers and geography clubs.",
      path: "/teachers",
    }),
});
/** "NGSS HS-ESS2-6 · Carbon cycling among Earth's spheres", for menus and search. */
const standardText = (id: string) =>
  [standardLabel(id), STANDARD_BY_ID[id]?.title].filter(Boolean).join(" · ");
const field = "mt-2 min-h-11 w-full rounded-lg border border-white/15 bg-basalt px-3 text-chalk";
const button =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 py-2 text-sm text-ice hover:bg-white/5";
const TEACHER_INDEX = buildIndex(
  LABS.filter((lab) => LAB_SCENES[lab.slug] && isListed(lab.slug)),
  (lab) => [
    { text: lab.title, weight: 6 },
    { text: lab.objective, weight: 3 },
    { text: lab.glossary.map((g) => g.term).join(" "), weight: 2 },
    { text: lab.standards.map(standardText).join(" "), weight: 2 },
  ],
);
function TeachersIndex() {
  const t = useT();
  const summary = useLabSummary();
  const spanish = useSpanishLabIndex();
  const search = Route.useSearch(),
    navigate = Route.useNavigate();
  /** "NGSS HS-ESS2-6 · Carbon cycling among Earth's spheres", in the reader's language. */
  const standardName = (id: string) =>
    [standardLabel(id), STANDARD_BY_ID[id]?.title && t(STANDARD_BY_ID[id].title)]
      .filter(Boolean)
      .join(" · ");
  // Spanish readers search the Spanish titles, summaries and terms, and the English titles too.
  const index = useMemo(
    () =>
      spanish
        ? buildIndex(
            LABS.filter((lab) => LAB_SCENES[lab.slug] && isListed(lab.slug)),
            (lab) => {
              const es = spanish[lab.slug];
              return es
                ? [
                    { text: es.title, weight: 6 },
                    { text: es.objective, weight: 3 },
                    { text: es.terms.join(" "), weight: 2 },
                    { text: lab.title, weight: 1 },
                  ]
                : [{ text: lab.title, weight: 6 }];
            },
            stemEs,
          )
        : TEACHER_INDEX,
    [spanish],
  );
  const [status, setStatus] = useState("");
  const shipped = LABS.filter((lab) => LAB_SCENES[lab.slug] && isListed(lab.slug));
  const ages = [...new Set(shipped.flatMap((lab) => lab.ages))];
  const used = [...new Set(shipped.flatMap((lab) => lab.standards))];
  const frameworks = [...new Set(used.map((id) => STANDARD_BY_ID[id].framework))].sort(byFramework);
  const standards = sortStandards(
    used.filter((id) => STANDARD_BY_ID[id].framework === search.framework),
  );
  const needle = (search.q ?? "").trim();
  const filtered = (needle ? searchIndex(index, needle) : shipped).filter(
    (lab) =>
      (!search.realm || lab.realm === search.realm) &&
      (!search.age || lab.ages.some((age) => age === search.age)) &&
      (!search.framework ||
        lab.standards.some((id) => STANDARD_BY_ID[id]?.framework === search.framework)) &&
      (!search.standard || lab.standards.includes(search.standard)),
  );
  function update(changes: Partial<TeacherSearch>) {
    void navigate({ search: (prev) => ({ ...prev, ...changes }), replace: true });
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus(t("Selection link copied."));
    } catch {
      setStatus(t("Copy the address-bar link to share this selection."));
    }
  }
  return (
    <main id="main" className="mx-auto max-w-[1280px] px-5 pb-24 pt-24">
      <h1 className="max-w-3xl font-display text-4xl text-chalk md:text-5xl">
        {t("Teacher notes")}
      </h1>
      <p className="mt-4 max-w-3xl text-lg leading-7 text-mist">
        {t(
          "Lesson notes, printable worksheets, LMS embeds and Guided links for every lab. Everything works without accounts.",
        )}
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Link
          to="/teachers/courses"
          className="group rounded-2xl border border-white/10 bg-basalt p-4 transition-colors hover:border-glacier/50"
        >
          <p className="font-display text-xl text-chalk group-hover:text-glacier">{t("Courses")}</p>
          <p className="mt-1 text-sm text-mist">
            {t("Labs arranged by NGSS, AP and GCSE units.")}
          </p>
        </Link>
        <Link
          to="/teachers/standards"
          className="group rounded-2xl border border-white/10 bg-basalt p-4 transition-colors hover:border-glacier/50"
        >
          <p className="font-display text-xl text-chalk group-hover:text-glacier">
            {t("Standards")}
          </p>
          <p className="mt-1 text-sm text-mist">
            {t("Find every lab mapped to a curriculum code.")}
          </p>
        </Link>
        <Link
          to="/teachers/check"
          className="group rounded-2xl border border-white/10 bg-basalt p-4 transition-colors hover:border-glacier/50"
        >
          <p className="font-display text-xl text-chalk group-hover:text-glacier">
            {t("Check hand-in codes")}
          </p>
          <p className="mt-1 text-sm text-mist">
            {t("Decode a student’s Guided lab answers in your browser.")}
          </p>
        </Link>
      </div>
      <ol
        className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4"
        aria-label={t("A lesson in four stages")}
      >
        {LESSON_PHASES.map((phase, i) => (
          <li key={phase.name} className="border-t border-glacier/30 py-4">
            <p className="font-mono text-xs text-glacier">0{i + 1}</p>
            <p className="mt-1 font-display text-xl">{t(phase.name)}</p>
            <p className="mt-2 text-sm leading-6 text-mist">
              {
                [
                  t("Notice a feature and ask a question."),
                  t("Change one variable in the model."),
                  t("Connect the result to a process."),
                  t("Explain the evidence in your own words."),
                ][i]
              }
            </p>
          </li>
        ))}
      </ol>
      <section
        aria-label={t("Find a lesson")}
        className="mt-8 rounded-2xl border border-white/10 bg-white/[.025] p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-sm text-mist">
            {t("Search lessons")}
            <input
              className={field}
              type="search"
              placeholder={t("Rivers, seasons, plate…")}
              value={search.q ?? ""}
              onChange={(e) => update({ q: e.target.value || undefined })}
            />
          </label>
          <label className="text-sm text-mist">
            {t("Subject")}
            <select
              className={field}
              value={search.realm ?? ""}
              onChange={(e) => update({ realm: e.target.value || undefined })}
            >
              <option value="">{t("All subjects")}</option>
              {REALMS.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {t(r.title)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-mist">
            {t("Teaching stage")}
            <select
              className={field}
              value={search.age ?? ""}
              onChange={(e) => update({ age: e.target.value || undefined })}
            >
              <option value="">{t("All stages")}</option>
              {ages.map((age) => (
                <option key={age}>{age}</option>
              ))}
            </select>
          </label>
          <label className="text-sm text-mist">
            {t("Curriculum")}
            <select
              className={field}
              value={search.framework ?? ""}
              onChange={(e) =>
                update({ framework: e.target.value || undefined, standard: undefined })
              }
            >
              <option value="">{t("All curricula")}</option>
              {frameworks.map((f) => (
                <option key={f} value={f}>
                  {t(FRAMEWORK_BY_ID[f as FrameworkId].short)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-mist">
            {t("Standard")}
            <select
              className={field}
              value={search.standard ?? ""}
              disabled={!search.framework}
              onChange={(e) => update({ standard: e.target.value || undefined })}
            >
              <option value="">
                {search.framework ? t("All standards") : t("Choose a curriculum first")}
              </option>
              {standards.map((id) => (
                <option key={id} value={id}>
                  {standardName(id)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="mr-auto text-sm text-mist" role="status">
            {t("{shown} of {total} lessons", { shown: filtered.length, total: shipped.length })}
          </p>
          <button className={button} onClick={() => void navigate({ search: {}, replace: true })}>
            {t("Clear filters")}
          </button>
          <button className={button} onClick={() => void share()}>
            {t("Share selection")}
          </button>
          <Link to="/teachers/standards" className={button}>
            {t("Standards alignment")}
          </Link>
        </div>
        <p className="mt-2 text-sm text-mist" aria-live="polite">
          {status}
        </p>
      </section>
      {!filtered.length && (
        <p className="mt-10 rounded-xl border border-white/10 p-6 text-mist">
          {t("No lessons match this selection. Clear a filter or try a broader term.")}
        </p>
      )}
      <div className="mt-10 space-y-12">
        {REALMS.map((realm) => {
          const labs = filtered.filter((lab) => lab.realm === realm.slug);
          return labs.length ? (
            <section key={realm.slug} id={`realm-${realm.slug}`}>
              <h2 className="border-b border-white/10 pb-3 font-display text-3xl">
                {t(realm.title)}
                <span className="ml-3 align-middle text-sm text-mist">
                  {labs.length === 1
                    ? t("{n} lesson", { n: 1 })
                    : t("{n} lessons", { n: labs.length })}
                </span>
              </h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {labs.map((lab) => (
                  <article
                    key={lab.slug}
                    className="zoom-card flex flex-col overflow-hidden rounded-[18px] border border-white/10 bg-basalt"
                  >
                    <Link
                      to="/teachers/$slug"
                      params={{ slug: lab.slug }}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="block overflow-hidden"
                    >
                      <img
                        src={labThumbSrc(lab.slug)}
                        srcSet={labThumbSrcSet(lab.slug)}
                        sizes={CARD_SIZES}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width="640"
                        height="480"
                        className="zoom-img aspect-[16/10] w-full bg-trench object-cover"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-xl leading-snug">
                        <Link
                          to="/teachers/$slug"
                          params={{ slug: lab.slug }}
                          className="hover:text-glacier"
                        >
                          {summary(lab).title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-chalk/90">
                        {summary(lab).objective}
                      </p>
                      <p className="mb-5 mt-4 line-clamp-4 border-l-2 border-glacier/40 pl-4 text-sm leading-6 text-mist">
                        <span className="mb-1 block font-medium text-chalk">
                          {t("Start a discussion")}
                        </span>
                        {summary(lab).preview}
                      </p>
                      <div className="mt-auto flex flex-wrap gap-2">
                        <Link to="/teachers/$slug" params={{ slug: lab.slug }} className={button}>
                          {t("Open teacher notes")}
                        </Link>
                        <a
                          href={lessonLink(lab)}
                          className={`${button} border-glacier/30 bg-glacier/10`}
                        >
                          {t("Open in projector view")}
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null;
        })}
      </div>
    </main>
  );
}
