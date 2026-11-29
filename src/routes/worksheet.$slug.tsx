import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { loadLab } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { LESSON_PHASES } from "@/lib/teachers/workflow";
import { headFor, siteOrigin } from "@/lib/seo";
import { labCard } from "@/lib/photo-cards";
import { useLang, useT } from "@/lib/i18n";
import { inSpanish, useSpanishLab } from "@/lib/labs/spanish";

export const Route = createFileRoute("/worksheet/$slug")({
  beforeLoad: ({ params }) => {
    if (!LAB_SCENES[params.slug] || !isListed(params.slug)) throw notFound();
  },
  loader: async ({ params }) => {
    const lab = await loadLab(params.slug);
    if (!lab) throw notFound();
    return { lab };
  },
  component: WorksheetPage,
  head: ({ params, loaderData }) =>
    headFor({
      title: loaderData ? `Worksheet · ${loaderData.lab.title}` : "Worksheet",
      description: loaderData
        ? `A printable student worksheet for the ${loaderData.lab.title} lab, with tasks, key words, quiz questions and an optional answer key.`
        : "A printable Geolens worksheet.",
      path: `/worksheet/${params.slug}`,
      image: labCard(params.slug)?.src,
      imageAlt: labCard(params.slug)?.alt,
    }),
});

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function Lines({ count }: { count: number }) {
  return (
    <div aria-hidden className="mt-2 space-y-6">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="border-b border-white/25" />
      ))}
    </div>
  );
}

function WorksheetPage() {
  const { lab: english } = Route.useLoaderData();
  const t = useT();
  const es = useSpanishLab(english.slug, useLang() === "es");
  const lab = useMemo(() => (es ? inSpanish(english, es) : english), [english, es]);
  const [answers, setAnswers] = useState(false);
  const [qr, setQr] = useState("");
  const url = `${siteOrigin()}/lab/${lab.slug}`;
  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" })
      .then(setQr)
      .catch(() => setQr(""));
  }, [url]);
  const tasks = lab.steps.slice(0, 3);

  return (
    <main
      id="main"
      data-worksheet
      className="mx-auto max-w-[800px] px-5 pb-24 pt-24 text-chalk print:max-w-none print:px-0 print:pt-0"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm" data-print-hide>
        <Link
          to="/teachers/$slug"
          params={{ slug: lab.slug }}
          className="inline-flex min-h-11 items-center text-ice hover:underline"
        >
          {t("Teacher notes")}
        </Link>
        <span className="text-mist">{"·"}</span>
        <Link
          to="/lab/$slug"
          params={{ slug: lab.slug }}
          className="inline-flex min-h-11 items-center text-ice hover:underline"
        >
          {t("Open the lab")}
        </Link>
        <span className="flex-1" />
        <label className="inline-flex min-h-11 items-center gap-2 text-mist">
          <input
            type="checkbox"
            checked={answers}
            onChange={(e) => setAnswers(e.target.checked)}
            className="accent-glacier"
          />
          {t("Include answer key")}
        </label>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-11 rounded-full border border-glacier/30 bg-glacier/10 px-5 text-glacier"
        >
          {t("Print worksheet")}
        </button>
      </div>

      <div className="mt-6 flex items-start gap-6 border-b border-white/15 pb-5 print:mt-0">
        <div className="flex-1">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-glacier">
            {t("Geolens worksheet")}
          </p>
          <h1 className="mt-2 font-display text-4xl">{lab.title}</h1>
          <p className="mt-3 leading-7 text-chalk/85">{lab.objective}</p>
        </div>
        {qr && (
          <figure className="w-28 shrink-0 text-center">
            <div
              className="rounded-lg bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <figcaption className="mt-1 text-[11px] leading-4 text-mist">
              {t("Scan to open the lab")}
            </figcaption>
          </figure>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-4 text-sm">
        {[t("Name"), t("Class"), t("Date")].map((field) => (
          <div key={field} className="flex items-end gap-2">
            <span className="text-mist">{field}</span>
            <span className="flex-1 border-b border-white/25" />
          </div>
        ))}
      </div>
      <p className="mt-4 break-all font-mono text-xs text-mist">{url}</p>

      <section className="mt-8">
        <h2 className="font-display text-2xl">{t("Tasks")}</h2>
        <ol className="mt-3 space-y-6">
          {tasks.map((step, i) => (
            <li key={step.title} className="break-inside-avoid">
              <p className="font-mono text-xs text-glacier">
                {`${i + 1} · ${LESSON_PHASES[i] ? t(LESSON_PHASES[i].name) : step.title}`}
              </p>
              <p className="mt-1 leading-7">{step.body}</p>
              <Lines count={i === 2 ? 5 : 3} />
            </li>
          ))}
        </ol>
      </section>

      {lab.glossary.length > 0 && (
        <section className="mt-10 break-inside-avoid">
          <h2 className="font-display text-2xl">{t("Key words")}</h2>
          <p className="mt-2 text-sm text-mist">
            {t("Use at least three of these words in your answers.")}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {lab.glossary.map((g) => (
              <li
                key={g.term}
                className="rounded-full border border-white/20 px-3 py-1 text-sm print:border-neutral-400"
              >
                {g.term}
              </li>
            ))}
          </ul>
        </section>
      )}

      {lab.questions.length > 0 && (
        <section className="mt-10 print:break-before-page print:mt-0">
          <h2 className="font-display text-2xl">{t("Check your understanding")}</h2>
          <p className="mt-2 text-sm text-mist">{t("Circle one answer for each question.")}</p>
          <ol className="mt-4 space-y-6">
            {lab.questions.map((q, i) => (
              <li key={q.prompt} className="break-inside-avoid">
                <p className="font-medium leading-7">{`${i + 1}. ${q.prompt}`}</p>
                <ul className="mt-2 space-y-1.5">
                  {q.choices.map((c, j) => (
                    <li key={c} className="flex gap-3 leading-6">
                      <span
                        aria-hidden
                        className="mt-1 inline-block size-4 shrink-0 rounded border border-white/40 print:border-neutral-600"
                      />
                      <span>
                        <span className="font-mono text-xs text-mist">{LETTERS[j]}</span> {c}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="mt-10 text-xs text-mist">
        {t("Geolens · free Earth-science labs · ")}
        {url.replace(/\/lab\/.*/, "")}
      </p>

      {answers && (
        <section className="mt-12 border-t border-white/15 pt-8 print:break-before-page print:border-0 print:pt-0">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-glacier">
            {t("For the teacher")}
          </p>
          <h2 className="mt-2 font-display text-2xl">
            {t("Answer key · {lab}", { lab: lab.title })}
          </h2>
          <ol className="mt-4 space-y-4">
            {lab.questions.map((q, i) => (
              <li key={q.prompt} className="break-inside-avoid leading-7">
                <p className="font-medium">
                  {`${i + 1}. ${LETTERS[q.answer]} · ${q.choices[q.answer]}`}
                </p>
                <p className="text-chalk/80">{q.explain}</p>
              </li>
            ))}
          </ol>
          {lab.teacher.pitfalls.length > 0 && (
            <>
              <h3 className="mt-6 font-display text-xl">{t("Points to watch for")}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 leading-7 text-chalk/80">
                {lab.teacher.pitfalls.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </main>
  );
}
