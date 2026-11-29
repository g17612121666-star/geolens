import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMemo } from "react";
import { loadLab } from "@/lib/labs/catalog";
import { LAB_SCENES } from "@/labs/registry";
import { isListed } from "@/lib/labs/status";
import { encodeHandIn } from "@/lib/hand-in";
import { useQuizAnswers } from "@/lib/quiz-progress";
import { useStudentName, useStudentWork, useTrials, written } from "@/lib/student-work";
import { trialTable } from "@/lib/labs/trials";
import { headFor } from "@/lib/seo";
import { labCard } from "@/lib/photo-cards";
import { isUsStandard, standardLabel } from "@/lib/labs/standards";
import { useLang, useT } from "@/lib/i18n";
import { inSpanish, useSpanishLab } from "@/lib/labs/spanish";

export const Route = createFileRoute("/slip/$slug")({
  beforeLoad: ({ params }) => {
    if (!LAB_SCENES[params.slug] || !isListed(params.slug)) throw notFound();
  },
  loader: async ({ params }) => {
    const lab = await loadLab(params.slug);
    if (!lab) throw notFound();
    return { lab };
  },
  component: SlipPage,
  head: ({ params, loaderData }) =>
    headFor({
      title: `Hand-in slip · ${loaderData?.lab.title ?? "Lab"}`,
      description: "A printable record of one student's work in a Geolens lab.",
      path: `/slip/${params.slug}`,
      image: labCard(params.slug)?.src,
      imageAlt: labCard(params.slug)?.alt,
    }),
});

const LETTERS = ["A", "B", "C", "D"];

/** A printable record of this student's work, built from this browser only. */
function SlipPage() {
  const { slug } = Route.useParams();
  const { lab: english } = Route.useLoaderData();
  const t = useT();
  const lang = useLang();
  const es = useSpanishLab(slug, lang === "es");
  const lab = useMemo(() => (es ? inSpanish(english, es) : english), [english, es]);
  const { first } = useQuizAnswers(slug);
  const { work } = useStudentWork(slug);
  const { trials } = useTrials(slug);
  const table = trialTable(trials, t);
  const [name, setName] = useStudentName();
  const correct = lab.questions.filter((q, i) => first[i] === q.answer).length;
  const answered = lab.questions.filter((_, i) => first[i] !== undefined).length;
  const code = encodeHandIn({
    slug,
    answers: lab.questions.map((_, i) => first[i] ?? null),
    date: new Date(),
    predicted: written(work.prediction),
    explained: written(work.claim) && written(work.evidence) && written(work.reasoning),
  });
  const us = lab.standards.filter(isUsStandard).map(standardLabel);
  const answerBlock = (label: string, text?: string) => (
    <div className="mt-3">
      <p className="text-sm font-medium text-chalk">{label}</p>
      <p className="mt-1 min-h-8 whitespace-pre-wrap border-b border-white/20 pb-2 text-chalk/90">
        {text?.trim() || "—"}
      </p>
    </div>
  );
  return (
    <main
      id="main"
      className="mx-auto max-w-[760px] px-5 pb-24 pt-24 text-chalk print:max-w-none print:px-0 print:pt-0"
    >
      <div className="flex flex-wrap items-center gap-3 text-sm" data-print-hide>
        <Link
          to="/lab/$slug"
          params={{ slug }}
          className="inline-flex min-h-11 items-center text-ice hover:underline"
        >
          {t("Back to the lab")}
        </Link>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-5"
        >
          {t("Print this slip")}
        </button>
      </div>
      <p className="section-label mt-6">{t("Geolens hand-in slip")}</p>
      <h1 className="mt-2 font-display text-3xl">{lab.title}</h1>
      <p className="mt-1 text-sm text-mist">
        {new Date().toLocaleDateString(lang === "es" ? "es-US" : "en-US", { dateStyle: "long" })}
        {us.length > 0 && ` · ${us.join(", ")}`}
      </p>
      <label className="mt-5 block text-sm text-mist">
        {t("Name")}
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block min-h-11 w-full rounded-lg border border-white/15 bg-basalt px-3 text-lg text-chalk print:border-0 print:border-b print:px-0"
          autoComplete="name"
        />
      </label>

      {lab.predict && (
        <section className="mt-6">
          <h2 className="font-display text-xl">{t("Prediction")}</h2>
          <p className="mt-1 text-sm text-mist">{lab.predict.prompt}</p>
          {answerBlock(t("My prediction"), work.prediction)}
        </section>
      )}

      {lab.cer && (
        <section className="mt-6">
          <h2 className="font-display text-xl">{t("Explain with evidence")}</h2>
          <p className="mt-1 text-sm text-mist">{lab.cer.prompt}</p>
          {answerBlock(t("Claim"), work.claim)}
          {answerBlock(t("Evidence from the model"), work.evidence)}
          {answerBlock(t("Reasoning"), work.reasoning)}
        </section>
      )}

      {trials.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-xl">{t("Data I recorded")}</h2>
          <p className="mt-1 text-sm text-mist">
            {t("Each row is one run of the model, oldest first.")}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/20 text-mist">
                  {table[0].map((head, i) => (
                    <th key={i} scope="col" className="px-2 py-1.5 font-medium">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.slice(1).map((row, i) => (
                  <tr key={i} className="border-b border-white/10 align-top">
                    {row.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row" className="px-2 py-1.5 font-medium">
                          {cell}
                        </th>
                      ) : (
                        <td key={j} className="px-2 py-1.5 text-chalk/90">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-display text-xl">
          {t("Check questions: {correct} of {total} correct on the first try", {
            correct,
            total: lab.questions.length,
          })}
        </h2>
        {answered < lab.questions.length && (
          <p className="mt-1 text-sm text-sandstone">
            {lab.questions.length - answered === 1
              ? t("1 question not answered yet.")
              : t("{n} questions not answered yet.", { n: lab.questions.length - answered })}
          </p>
        )}
        <ol className="mt-3 space-y-2 text-sm">
          {lab.questions.map((q, i) => {
            const pick = first[i];
            return (
              <li key={q.prompt}>
                <span className="text-chalk">{`${i + 1}. ${q.prompt} `}</span>
                <span className="text-mist">
                  {pick === undefined
                    ? t("Not answered.")
                    : pick === q.answer
                      ? t("First answer {letter} ✓", { letter: LETTERS[pick] })
                      : t("First answer {letter} ✗ (answer {right})", {
                          letter: LETTERS[pick],
                          right: LETTERS[q.answer],
                        })}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-8 rounded-xl border border-white/20 p-4">
        <p className="text-sm text-mist">{t("Hand-in code")}</p>
        <p className="mt-1 font-mono text-3xl tracking-[0.15em]">{code}</p>
        <p className="mt-2 text-xs text-mist">
          {t(
            "Your teacher enters this code on the Geolens Teachers page, under Check hand-in codes. The code holds no name and none of your written answers.",
          )}
        </p>
      </section>
    </main>
  );
}
