import { lazy, Suspense } from "react";
import { YouTubeFilm } from "@/components/youtube-film";
import { ScientificText } from "@/components/scientific-text";
import { Link } from "@tanstack/react-router";
import type { LabMeta, PanelTab } from "@/lib/labs/types";
import { useLabControls } from "@/lib/store/lab-controls";
import { cn } from "@/lib/utils";
import { Figure } from "@/components/figure";
import { LabDiagram } from "@/components/diagrams/lab-diagram";
import { labFigures, termThumb } from "@/lib/figures";
import { labVideos } from "@/lib/lab-videos";
import { useQuizAnswers } from "@/lib/quiz-progress";
import { PRODUCER_MAILTO } from "@/lib/contact";
import { Gallery } from "@/components/gallery";
import { LAB_GALLERY } from "@/lib/media-galleries";
import { SpeakButton } from "@/components/speak-button";
import { HandInPanel } from "./hand-in-panel";
import { useLang, useT } from "@/lib/i18n";
import { useSpanishCaseIndex } from "@/lib/cases-es";
import { LABS, useLabSummary } from "@/lib/labs/catalog";
import { labThumbSrc } from "@/lib/lab-thumbs";

import { fieldLabs, diagramLabs } from "./diagram-labs";

const RiverGuide = lazy(() => import("../diagrams/river-guide"));
const ProcessGuide = lazy(() => import("../diagrams/process-guide"));
const StormSection = lazy(() => import("../diagrams/storm-section"));
const FieldGuide = lazy(() => import("../diagrams/field-guide"));
const LiveDiagram = lazy(() => import("../diagrams/live-diagram"));

const WHY_LABELS = ["Why it happens", "Try a comparison", "Reading the result"] as const;

export function WhyPanel({ lab, onShowModel }: { lab: LabMeta; onShowModel?: () => void }) {
  const tab = useLabControls((s) => s.panelTab);
  const setTab = useLabControls((s) => s.setPanelTab);
  const projector = useLabControls((s) => s.layout === "projector");
  const exam = useLabControls((s) => s.examLanguage);
  const setExam = useLabControls((s) => s.setExam);
  const pairs = lab.misconceptions;
  const figs = labFigures(lab.slug);
  const videos = labVideos(lab.slug);
  const gallery = (LAB_GALLERY[lab.slug] ?? []).filter((g) => g.src !== figs[0]?.src);
  const seenTermSrc = new Set<string>();
  const t = useT();
  const lang = useLang();
  const spanishCases = useSpanishCaseIndex();

  return (
    <aside
      aria-label={t("Explanations, terms and quiz")}
      className="pointer-events-auto flex w-full shrink-0 flex-col rounded-2xl border border-white/10 bg-basalt/95"
    >
      <div className="flex border-b border-white/10" role="tablist" aria-label={t("Lab guide")}>
        {(
          [
            ["why", "Why"],
            ["terms", "Terms"],
            ...(!projector ? ([["check", "Check"]] as const) : []),
            ["teach", "Teach"],
          ] as readonly [PanelTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            role="tab"
            aria-selected={tab === id}
            className={cn(
              "flex min-h-11 flex-1 items-center justify-center whitespace-nowrap px-1 text-[13px] font-medium uppercase",
              // Spanish tab names are longer, so they keep one line with tighter letter spacing.
              lang === "es" ? "tracking-[0.04em]" : "tracking-[0.12em]",
              tab === id ? "text-glacier" : "text-mist hover:text-chalk",
            )}
            aria-label={t(id === "teach" ? "Teacher" : label)}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div className="p-4 text-sm leading-6" role="tabpanel">
        {tab === "why" && (
          <div className="space-y-4">
            {["groundwater", "earthquakes", "water-cycle", "volcanoes", "coasts"].includes(
              lab.slug,
            ) && (
              <Suspense fallback={null}>
                <ProcessGuide slug={lab.slug} />
              </Suspense>
            )}
            {[
              "river-erosion",
              "river-deposition",
              "rivers",
              "drainage-basin",
              "river-hydrology",
            ].includes(lab.slug) && (
              <Suspense fallback={null}>
                <RiverGuide slug={lab.slug} />
              </Suspense>
            )}
            {lab.slug === "hydrograph" && (
              <Suspense fallback={null}>
                <StormSection />
              </Suspense>
            )}
            {diagramLabs.has(lab.slug) && (
              <Suspense fallback={null}>
                {fieldLabs.has(lab.slug) ? (
                  <FieldGuide key={lab.slug} slug={lab.slug} onShowModel={onShowModel} />
                ) : (
                  <LiveDiagram key={lab.slug} slug={lab.slug} lang={lang} />
                )}
              </Suspense>
            )}
            {lab.why.map((w, i) => (
              <div key={w.slice(0, 56)}>
                <p className="section-label">
                  {WHY_LABELS[i] ? t(WHY_LABELS[i]) : t("Note {n}", { n: i + 1 })}
                </p>
                <p className="mt-2 text-sm leading-6 text-chalk/90">
                  <ScientificText>{w}</ScientificText>
                </p>
                {i === 0 &&
                  (diagramLabs.has(lab.slug) ? (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-glacier">
                        {lang === "es" ? "Diagrama de referencia" : "Reference diagram"}
                      </summary>
                      <LabDiagram slug={lab.slug} />
                    </details>
                  ) : (
                    <LabDiagram slug={lab.slug} />
                  ))}
                {i === 0 && figs[0] && <Figure {...figs[0]} />}
              </div>
            ))}
            {videos.length > 0 && (
              <div className="space-y-4">
                <p className="section-label">{videos.length > 1 ? t("Films") : t("Film")}</p>
                {videos.map((video) => (
                  <div key={video.youtubeId}>
                    <div className="overflow-hidden rounded-xl border border-white/10">
                      <YouTubeFilm video={video} />
                    </div>
                    <p className="mt-2 text-sm leading-5 text-mist">
                      <span lang="en">
                        {video.title} — {video.source}.
                      </span>
                      {lang === "es" && <> {t("The film is in English.")}</>}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <p className="section-label">{t("A common misunderstanding")}</p>
            {pairs.slice(0, 1).map((m) => (
              <div key={m.claim} className="rounded-[10px] border border-fault/30 bg-fault/10 p-3">
                <p className="font-medium text-fault">{m.claim}</p>
                <p className="mt-2 text-chalk">{m.truth}</p>
              </div>
            ))}
            {lab.cases.length > 0 && (
              <div>
                <p className="section-label mb-2">{t("Cases")}</p>
                <ul className="space-y-1">
                  {lab.cases.map((c) => (
                    <li key={c.slug}>
                      <Link
                        to="/case/$slug"
                        params={{ slug: c.slug }}
                        className="text-ice hover:underline"
                      >
                        {spanishCases?.[c.slug]?.title ?? c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {gallery.length > 0 && (
              <div>
                <p className="section-label mb-2">{t("Real examples")}</p>
                <Gallery figures={gallery} columns={1} />
              </div>
            )}
          </div>
        )}
        <div className={cn("space-y-3", tab !== "terms" && "hidden")}>
          {lab.glossary.some((g) => g.exam) && (
            <label className="flex min-h-11 items-center justify-between gap-2 text-mist">
              {t("Exam language")}
              <input
                type="checkbox"
                checked={exam}
                onChange={(e) => setExam(e.target.checked)}
                className="accent-glacier"
              />
            </label>
          )}
          {lab.glossary.map((g, index) => {
            const tfig = termThumb(lab.slug, g.key ?? g.term);
            const show = tfig && !seenTermSrc.has(tfig.src);
            if (tfig && show) seenTermSrc.add(tfig.src);
            return (
              <div key={`${g.term}-${index}`}>
                <p className="flex items-center justify-between gap-2 font-medium text-chalk">
                  {exam && g.exam ? g.exam : g.term}
                  <SpeakButton
                    text={exam && g.exam ? g.exam : g.term}
                    label={t("Say {term}", { term: exam && g.exam ? g.exam : g.term })}
                    lang={lang}
                    className="-my-2"
                  />
                </p>
                {exam && g.exam && <p className="font-mono text-[13px] text-mist">{g.term}</p>}
                <p className="mt-1 text-mist">{g.def}</p>
                {show && tfig && <Figure {...tfig} size="sm" />}
              </div>
            );
          })}
        </div>
        {tab === "check" &&
          (projector ? (
            <p className="text-mist">
              {t(
                "Check questions are hidden in classroom mode so answers are not shown on the projector.",
              )}
            </p>
          ) : (
            <CheckList lab={lab} />
          ))}
        {tab === "teach" && (
          <div className="space-y-3">
            {(figs[1] ?? figs[0]) && <Figure {...(figs[1] ?? figs[0])!} size="sm" />}
            <p className="section-label">{t("Lead a lesson or club discussion")}</p>
            {lab.teacher.script
              .split(/\n\n|\n/)
              .filter(Boolean)
              .map((paragraph, index) => (
                <p key={index} className="text-chalk/90">
                  {paragraph}
                </p>
              ))}
            {lab.cer && (
              <details className="rounded-xl border border-white/10 p-3">
                <summary className="cursor-pointer text-chalk">
                  {t("Model answer for the Guided explanation")}
                </summary>
                <p className="mt-2 text-chalk/90">{lab.cer.prompt}</p>
                <p className="mt-2 text-mist">
                  <span className="text-glacier">{t("Claim. ")}</span>
                  {lab.cer.claim}
                </p>
                <p className="mt-1 text-mist">
                  <span className="text-glacier">{t("Evidence. ")}</span>
                  {lab.cer.evidence}
                </p>
                <p className="mt-1 text-mist">
                  <span className="text-glacier">{t("Reasoning. ")}</span>
                  {lab.cer.reasoning}
                </p>
              </details>
            )}
            <p className="section-label">{t("Points to watch for")}</p>
            <ul className="list-disc space-y-1 pl-4 text-mist">
              {lab.teacher.pitfalls.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <details className="border-t border-white/10 pt-3">
              <summary className="cursor-pointer text-chalk">
                {t("Sources and model notes")}
              </summary>
              {lab.modelNotes && (
                <div className="mt-3 space-y-3 text-mist">
                  {lab.modelNotes.map((note, index) => (
                    <p key={index}>
                      <ScientificText>{note}</ScientificText>
                    </p>
                  ))}
                </div>
              )}
              {/* Sources keep their own (English) titles. */}
              <ul lang="en" className="mt-3 space-y-2 text-mist">
                {lab.sources.map((s) => (
                  <li key={s.label}>
                    {s.href ? (
                      <a
                        href={s.href}
                        className="text-ice hover:underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.label}
                      </a>
                    ) : (
                      s.label
                    )}
                  </li>
                ))}
              </ul>
            </details>
            <Link
              to="/teachers/$slug"
              params={{ slug: lab.slug }}
              className="inline-flex h-11 items-center text-ice hover:underline"
            >
              {t("Open the teacher notes")}
            </Link>
            <Link
              to="/worksheet/$slug"
              params={{ slug: lab.slug }}
              className="inline-flex h-11 items-center text-ice hover:underline"
            >
              {t("Printable student worksheet")}
            </Link>
            <a
              href={`${PRODUCER_MAILTO}?subject=${encodeURIComponent(`Geolens: mistake in ${lab.title}`)}&body=${encodeURIComponent(`Lab: ${lab.title} (/lab/${lab.slug})\n\nWhat looks wrong, and where:\n`)}`}
              className="inline-flex h-11 items-center text-ice hover:underline"
            >
              {t("Report a mistake in this lab")}
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}

function CheckList({ lab }: { lab: LabMeta }) {
  const qs = lab.questions;
  const { picked, pick, reset } = useQuizAnswers(lab.slug);
  const answered = qs.filter((_, i) => picked[i] !== undefined).length;
  const correct = qs.filter((q, i) => picked[i] === q.answer).length;
  const t = useT();
  const summary = useLabSummary();
  const nextLabs = (() => {
    const siblings = LABS.filter((l) => l.realm === lab.realm);
    const idx = siblings.findIndex((l) => l.slug === lab.slug);
    if (siblings.length <= 1) return [];
    const ordered = idx >= 0 ? [...siblings.slice(idx + 1), ...siblings.slice(0, idx)] : siblings;
    return ordered
      .filter((l) => l.slug !== lab.slug)
      .slice(0, 2)
      .map(summary);
  })();
  return (
    <div className="space-y-5">
      <p className="text-mist">
        {t("Choose an answer, then compare your reasoning with the explanation.")}
      </p>
      {answered > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-white/10 px-3 py-2 text-[13px]">
          <p className="text-chalk" role="status">
            {answered < qs.length
              ? t("{answered} of {total} answered · {correct} correct", {
                  answered,
                  total: qs.length,
                  correct,
                })
              : t("{correct} of {total} correct", { correct, total: qs.length })}
            <span className="text-mist">{t(" · saved on this device")}</span>
          </p>
          <button type="button" onClick={reset} className="min-h-11 text-ice hover:underline">
            {t("Start again")}
          </button>
        </div>
      )}
      {qs.map((q, i) => {
        const choice = picked[i];
        const shown = choice !== undefined;
        const ok = shown && choice === q.answer;
        return (
          <div key={q.prompt}>
            <p className="font-medium text-chalk">
              {i + 1}. {q.prompt}
            </p>
            <ul className="mt-2 space-y-1.5">
              {q.choices.map((c, j) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => pick(i, j)}
                    className={cn(
                      "min-h-11 w-full rounded-[10px] border px-3 py-2 text-left text-[13px]",
                      choice === j
                        ? ok
                          ? "border-moss/50 bg-moss/15 text-chalk"
                          : "border-fault/50 bg-fault/15 text-chalk"
                        : "border-white/10 text-mist hover:border-white/25 hover:text-chalk",
                    )}
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
            {shown && (
              <div className="mt-3 text-sm leading-6" role="status">
                <p className={ok ? "font-medium text-glacier" : "font-medium text-sandstone"}>
                  {t(ok ? "That’s right." : "Take another look.")}
                </p>
                <p className="mt-1 text-mist">
                  <ScientificText>{q.explain}</ScientificText>
                </p>
              </div>
            )}
          </div>
        );
      })}
      <HandInPanel lab={lab} />
      {answered === qs.length && nextLabs.length > 0 && (
        <div className="border-t border-white/10 pt-4">
          <p className="section-label">{t("Next up")}</p>
          <ul className="mt-2.5 space-y-2">
            {nextLabs.map((next) => (
              <li key={next.slug}>
                <Link
                  to="/lab/$slug"
                  params={{ slug: next.slug }}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/4 p-2 transition-colors hover:border-glacier/50 hover:bg-white/8"
                >
                  <img
                    src={labThumbSrc(next.slug, 160)}
                    width={56}
                    height={42}
                    alt=""
                    className="h-[42px] w-14 shrink-0 rounded-md bg-[#f7f3eb] object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-chalk group-hover:text-glacier">
                      {next.title}
                    </span>
                    <span className="block truncate text-xs text-mist">{next.hook}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
