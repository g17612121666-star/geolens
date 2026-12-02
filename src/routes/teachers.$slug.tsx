import { ProgressFrame } from "@/components/progress-media";
import { YouTubeFilm } from "@/components/youtube-film";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { LABS, loadLab, useLabSummary } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { teacherArticle } from "@/lib/teachers/article";
import { Figure } from "@/components/figure";
import { labFigures, teacherHero, termFigure } from "@/lib/figures";
import { labVideos } from "@/lib/lab-videos";
import { headFor, siteOrigin } from "@/lib/seo";
import { ClassroomShare } from "@/components/classroom-share";
import { EmbedButton } from "@/components/lab/embed-button";
import { useMemo, useState } from "react";
import { LESSON_PHASES, lessonLink, lessonOutline } from "@/lib/teachers/workflow";
import { STANDARD_BY_ID, isUsStandard, sortStandards, standardLabel } from "@/lib/labs/standards";
import { ngssUrl } from "@/lib/labs/ngss";
import { NgssDimensions } from "@/components/ngss-dimensions";
import { useLang, useT } from "@/lib/i18n";
import { inSpanish, useSpanishLab } from "@/lib/labs/spanish";

export const Route = createFileRoute("/teachers/$slug")({
  beforeLoad: ({ params }) => {
    if (!LAB_SCENES[params.slug] || !isListed(params.slug)) throw notFound();
  },
  loader: async ({ params }) => {
    const [lab, { labFigures: figures }] = await Promise.all([
      loadLab(params.slug),
      import("@/lib/figures"),
    ]);
    if (!lab) throw notFound();
    const hero = figures(lab.slug)[0];
    return { lab, image: hero?.src, imageAlt: hero?.alt };
  },
  component: TeacherArticlePage,
  head: ({ params, loaderData }) =>
    headFor({
      title: loaderData ? `Teacher notes · ${loaderData.lab.title}` : "Teacher notes",
      description: loaderData
        ? `Illustrated lesson notes, a 3D demonstration and discussion questions for ${loaderData.lab.title}. Free for teachers and geography clubs.`
        : "Free teacher notes from Geolens.",
      path: `/teachers/${params.slug}`,
      image: loaderData?.image,
      imageAlt: loaderData?.imageAlt,
    }),
});

function TeacherArticlePage() {
  const { slug } = Route.useParams();
  const { lab: english } = Route.useLoaderData();
  if (!LAB_SCENES[slug] || !isListed(slug)) throw notFound();
  const t = useT();
  const summary = useLabSummary();
  const es = useSpanishLab(slug, useLang() === "es");
  const lab = useMemo(() => (es ? inSpanish(english, es) : english), [english, es]);
  const article = teacherArticle(lab, t);
  const figs = labFigures(lab.slug);
  const hero = teacherHero(lab.slug) ?? figs[0];
  // A Spanish lab keeps each term's English name as its key, which photos and the glossary use.
  const details = lab.glossary
    .map((g) => ({ term: g.term, key: g.key ?? g.term, figure: termFigure(g.key ?? g.term) }))
    .filter(
      (item, i, all) =>
        item.figure &&
        item.figure.src !== hero?.src &&
        all.findIndex((other) => other.figure?.src === item.figure?.src) === i,
    )
    .slice(0, 2);
  const videos = labVideos(lab.slug);
  const more = LABS.filter(
    (l) => l.realm === lab.realm && l.slug !== lab.slug && isListed(l.slug),
  ).slice(0, 4);
  const [status, setStatus] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const [modelOpen, setModelOpen] = useState(false);
  const [largeText, setLargeText] = useState(false);

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setManualCopy("");
      setStatus(message);
    } catch {
      setManualCopy(text);
      setStatus(t("Clipboard access is unavailable. Select and copy the text below."));
    }
  }
  function downloadOutline() {
    const blob = new Blob([lessonOutline(lab, window.location.origin, t)], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `geolens-${lab.slug}-lesson.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(t("Lesson outline prepared for download."));
  }

  return (
    <main
      id="main"
      data-teacher-note
      className={`mx-auto px-5 pb-24 pt-24 print:max-w-none print:px-0 print:pt-0 ${largeText ? "max-w-[960px] text-xl" : "max-w-[800px]"}`}
    >
      <p className="section-label">{t("Teachers")}</p>
      <p className="mt-2 font-mono text-sm text-glacier">{article.kicker}</p>
      <h1 className="mt-3 font-display text-4xl text-chalk md:text-5xl">{article.title}</h1>
      <p className="mt-4 text-sm text-mist" data-print-hide>
        <Link to="/teachers" className="text-ice hover:underline">
          {t("All teacher notes")}
        </Link>
        {" · "}
        <Link to="/lab/$slug" params={{ slug: lab.slug }} className="text-ice hover:underline">
          {t("Open the lab")}
        </Link>
      </p>

      <div className="mt-5 flex flex-wrap gap-2 text-sm" data-print-hide>
        <a
          href={lessonLink(lab)}
          className="inline-flex min-h-11 items-center rounded-full border border-glacier/30 bg-glacier/10 px-4 text-glacier"
        >
          {t("Open in projector view")}
        </a>
        <button
          className="min-h-11 rounded-full border border-white/15 px-4 text-ice"
          onClick={() =>
            void copy(lessonOutline(lab, window.location.origin, t), t("Lesson outline copied."))
          }
        >
          {t("Copy outline")}
        </button>
        <button
          className="min-h-11 rounded-full border border-white/15 px-4 text-ice"
          onClick={downloadOutline}
        >
          {t("Download outline")}
        </button>
        <button
          className="min-h-11 rounded-full border border-white/15 px-4 text-ice"
          onClick={() => window.print()}
        >
          {t("Print lesson")}
        </button>
        <Link
          to="/worksheet/$slug"
          params={{ slug: lab.slug }}
          className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-ice"
        >
          {t("Student worksheet")}
        </Link>
        <button
          className="min-h-11 rounded-full border border-glacier/30 px-4 text-glacier"
          onClick={() =>
            void copy(
              `${window.location.origin}/lab/${lab.slug}?guided=1`,
              t("Guided link copied. Students predict, explore, explain and get a hand-in code."),
            )
          }
        >
          {t("Copy Guided student link")}
        </button>
        <ClassroomShare
          href={`${siteOrigin()}/lab/${lab.slug}?guided=1`}
          current={() => `${window.location.origin}/lab/${lab.slug}?guided=1`}
          className="inline-flex min-h-11 items-center rounded-full border border-glacier/30 bg-glacier/10 px-4 text-glacier"
        >
          {t("Share Guided lab to Google Classroom")}
        </ClassroomShare>
        <EmbedButton
          slug={lab.slug}
          title={lab.title}
          label={t("Embed in a course page")}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-ice"
        />
        <button
          className="min-h-11 rounded-full border border-white/15 px-4 text-ice"
          aria-pressed={largeText}
          onClick={() => setLargeText((v) => !v)}
        >
          {t("Large text")}
        </button>
      </div>
      <p className="mt-3 text-sm text-mist" role="status" data-print-hide>
        {status}
      </p>
      {manualCopy && (
        <label className="mt-3 block text-sm text-mist" data-print-hide>
          {t("Text to copy")}
          <textarea
            readOnly
            value={manualCopy}
            onFocus={(e) => e.target.select()}
            className="mt-2 h-40 w-full rounded-xl border border-white/20 bg-basalt p-3 text-chalk"
          />
        </label>
      )}

      {hero && <Figure {...hero} className="mt-8" />}
      <Standards ids={lab.standards} />
      {(lab.predict || lab.cer) && (
        <section className="mt-8" aria-label={t("Guided activity")}>
          <h2 className="font-display text-2xl">{t("Guided activity and model answer")}</h2>
          <p className="mt-2 text-sm leading-6 text-mist">
            {t(
              "The Guided link asks students to predict before the model opens, explore, then explain with claim, evidence and reasoning. Their hand-in code shows whether each part was written; the slip carries the writing.",
            )}
          </p>
          {lab.predict && (
            <p className="mt-4 leading-7">
              <span className="font-medium text-chalk">{t("Prediction prompt: ")}</span>
              <span className="text-mist">{lab.predict.prompt}</span>
            </p>
          )}
          {lab.cer && (
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[.025] p-5 leading-7">
              <p className="font-medium text-chalk">{lab.cer.prompt}</p>
              <p className="mt-3">
                <span className="font-medium text-glacier">{t("Claim. ")}</span>
                <span className="text-mist">{lab.cer.claim}</span>
              </p>
              <p className="mt-2">
                <span className="font-medium text-glacier">{t("Evidence. ")}</span>
                <span className="text-mist">{lab.cer.evidence}</span>
              </p>
              <p className="mt-2">
                <span className="font-medium text-glacier">{t("Reasoning. ")}</span>
                <span className="text-mist">{lab.cer.reasoning}</span>
              </p>
            </div>
          )}
        </section>
      )}
      <section className="mt-8" aria-label={t("Lesson plan")}>
        <h2 className="font-display text-2xl">{t("A suggested lesson sequence")}</h2>
        <p className="mt-3 leading-7 text-mist">
          {t(
            "Use these stages at your own pace. Pause for students to sketch, compare observations or lead part of the demonstration.",
          )}
        </p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {LESSON_PHASES.map((phase, i) => (
            <li key={phase.name} className="rounded-xl border border-white/10 bg-white/[.025] p-5">
              <p className="font-mono text-xs text-glacier">0{i + 1}</p>
              <h3 className="mt-1 font-display text-2xl">{t(phase.name)}</h3>
              <p className="mt-2 leading-7 text-mist">{lab.steps[i]?.body}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 text-sm" data-print-hide>
                <a
                  className="inline-flex min-h-11 items-center text-ice underline"
                  href={lessonLink(lab, i)}
                >
                  {t("Open {phase}", { phase: t(phase.name) })}
                </a>
                <button
                  className="min-h-11 text-ice underline"
                  onClick={() =>
                    void copy(
                      `${window.location.origin}${lessonLink(lab, i)}`,
                      t("{phase} link copied.", { phase: t(phase.name) }),
                    )
                  }
                >
                  {t("Copy {phase} link", { phase: t(phase.name) })}
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8" data-print-hide>
        <h2 className="font-display text-2xl">{t("Rehearse with the model")}</h2>
        <p className="mt-2 text-sm leading-6 text-mist">
          {t(
            "The same scene and controls as the lab. Load it when you are ready; use Open in projector view for the full classroom view.",
          )}
        </p>
        <button
          className="mt-3 min-h-11 rounded-full border border-white/15 px-4 text-sm text-ice"
          aria-expanded={modelOpen}
          onClick={() => setModelOpen((v) => !v)}
        >
          {modelOpen ? t("Close model") : t("Load interactive model")}
        </button>
        {modelOpen && (
          <ProgressFrame
            key={lab.slug}
            title={t("{lab} interactive rehearsal", { lab: lab.title })}
            loadingLabel={t("Loading interactive model")}
            loadingDetail={t("Preparing the model and its controls for your lesson.")}
            src={lessonLink(lab)}
            className="mt-4 h-[780px] w-full rounded-xl border border-white/10"
            allow="fullscreen"
            allowFullScreen
          />
        )}
      </section>

      {article.sections.map((s) => (
        <section key={s.heading} className="mt-10">
          <h2 className="font-display text-2xl text-chalk">{s.heading}</h2>
          {s.heading.startsWith("Figures") && figs[0] && figs[0].src !== hero?.src && (
            <Figure {...figs[0]} className="mt-4" />
          )}
          {s.paragraphs.map((p) => (
            <p
              key={p.slice(0, 72)}
              className={`mt-4 text-chalk/90 ${largeText ? "text-xl leading-9" : "text-[17px] leading-8"}`}
            >
              {p}
            </p>
          ))}
        </section>
      ))}

      {details.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl">{t("Look more closely")}</h2>
          <p className="mt-3 leading-7 text-mist">
            {t(
              "Use these observations to connect the vocabulary to features students can identify.",
            )}
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {details.map(({ term, key, figure }) => (
              <div key={key}>
                <h3 className="font-display text-xl">{term}</h3>
                <Figure {...figure!} size="sm" />
                <Link
                  to="/glossary"
                  search={{ term: key }}
                  className="inline-flex min-h-11 items-center text-sm text-ice underline"
                >
                  {t("Read the definition")}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl">{t("Sources for the lesson")}</h2>
        {/* Sources keep their own (English) titles. */}
        <ul lang="en" className="mt-3 space-y-2 text-sm leading-6">
          {lab.sources.map((source, i) => (
            <li key={`${source.label}-${i}`}>
              {source.href ? (
                <a
                  href={source.href}
                  className="text-ice underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.label}
                </a>
              ) : (
                source.label
              )}
            </li>
          ))}
        </ul>
      </section>

      {videos.length > 0 && (
        <section className="mt-10" data-print-hide>
          <h2 className="font-display text-2xl text-chalk">{t("Watch an explanation")}</h2>
          <div className={`mt-4 grid gap-6 ${videos.length > 1 ? "md:grid-cols-2" : ""}`}>
            {videos.map((video) => (
              <div key={video.youtubeId}>
                <div className="overflow-hidden rounded-2xl border border-white/10">
                  <YouTubeFilm video={video} />
                </div>
                <p lang="en" className="mt-2 text-sm text-mist">
                  {video.title} <span className="block mt-1">{video.source}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl text-chalk">{t("More in this subject")}</h2>
          <ul className="mt-3 space-y-2">
            {more.map((l) => (
              <li key={l.slug}>
                <Link
                  to="/teachers/$slug"
                  params={{ slug: l.slug }}
                  className="text-ice hover:underline"
                >
                  {summary(l).title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

/** The lab's standards: US frameworks first, England's curriculum and specifications folded. */
function Standards({ ids }: { ids: string[] }) {
  const t = useT();
  const sorted = sortStandards(ids),
    us = sorted.filter(isUsStandard),
    uk = sorted.filter((id) => !isUsStandard(id));
  const item = (id: string) => {
    const url = ngssUrl(id);
    return (
      <li key={id}>
        <span lang="en" className="font-mono text-glacier">
          {standardLabel(id)}
        </span>
        {STANDARD_BY_ID[id]?.title && (
          <span className="text-mist"> · {t(STANDARD_BY_ID[id].title)}</span>
        )}
        {url && (
          <div className="mb-2 mt-1 border-l border-white/15 pl-3">
            <NgssDimensions id={id} detail />
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-ice underline underline-offset-4"
              data-print-hide
            >
              {t("Full expectation on nextgenscience.org")}
              <span className="sr-only">{t(" (opens in a new tab)")}</span>
            </a>
          </div>
        )}
      </li>
    );
  };
  return (
    <section className="mt-8" aria-label={t("Standards")}>
      <h2 className="font-display text-2xl">{t("Standards")}</h2>
      {us.length > 0 && <ul className="mt-3 space-y-1.5 text-sm leading-6">{us.map(item)}</ul>}
      {uk.length > 0 && (
        <details className="mt-3 text-sm leading-6">
          <summary className="cursor-pointer text-mist">
            {t("England: KS3, GCSE and A-level")}
          </summary>
          <ul className="mt-2 space-y-1.5">{uk.map(item)}</ul>
        </details>
      )}
      <p className="mt-3 text-sm" data-print-hide>
        <Link to="/teachers/standards" className="text-ice hover:underline">
          {t("Every lab by standard")}
        </Link>
      </p>
    </section>
  );
}
