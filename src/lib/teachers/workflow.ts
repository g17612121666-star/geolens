import type { LabMeta } from "../labs/types";
import { defaultParams } from "../labs/defaults";
import { STANDARD_BY_ID, sortStandards, standardLabel } from "../labs/standards";
import { msg, translate, type Vars } from "../i18n";

export const LESSON_PHASES = [
  { name: msg("Observe") },
  { name: msg("Tinker") },
  { name: msg("Explain") },
  { name: msg("Check") },
] as const;

/** Puts English text into the reader's language: the page's t(), or English by default. */
type Translate = (text: string, vars?: Vars) => string;
const english: Translate = (text, vars) => translate("en", text, vars);

/**
 * Start each shared lesson from the same paused, inspectable state. With the full lesson the link
 * also spells out the default settings; without it (a list of labs) the lab applies the same
 * defaults when it opens.
 */
export function lessonLink(
  lab: Pick<LabMeta, "slug"> & Partial<Pick<LabMeta, "controls">>,
  step = 0,
) {
  const q = new URLSearchParams({
    layout: "projector",
    lesson: "1",
    step: String(step),
    t: ".4",
    labels: "1",
  });
  if (lab.controls) {
    for (const [key, value] of Object.entries(defaultParams({ controls: lab.controls })))
      q.set(key, String(value));
    if (lab.controls.slice) q.set("slice", ".42");
  }
  return `/lab/${lab.slug}?${q}`;
}

/** A plain-text lesson outline to copy or download (pass a Spanish lab and t() for Spanish). */
export function lessonOutline(lab: LabMeta, origin: string, tr: Translate = english) {
  const exit = lab.questions[0];
  return [
    tr("{title} — Geolens lesson notes", { title: lab.title }),
    tr("Aim: {aim}", { aim: lab.objective }),
    tr("Standards"),
    ...sortStandards(lab.standards).map((id) =>
      [standardLabel(id), STANDARD_BY_ID[id]?.title && tr(STANDARD_BY_ID[id].title)]
        .filter(Boolean)
        .join(" — "),
    ),
    ...LESSON_PHASES.flatMap((phase, i) => [
      `${i + 1}. ${tr(phase.name)}`,
      lab.steps[i]?.body ?? "",
      `${origin}${lessonLink(lab, i)}`,
    ]),
    tr("Guide the demonstration"),
    lab.teacher.script,
    tr("Misconceptions"),
    ...lab.misconceptions.map(
      (m) =>
        `${tr("Claim: {claim}", { claim: m.claim })}\n${tr("Correction: {truth}", { truth: m.truth })}`,
    ),
    tr("Teaching notes"),
    ...lab.teacher.pitfalls,
    ...(exit
      ? [
          tr("Exit question"),
          exit.prompt,
          ...exit.choices.map((c, i) => `${i + 1}. ${c}`),
          tr("Answer: {number}. {explanation}", {
            number: exit.answer + 1,
            explanation: exit.explain,
          }),
        ]
      : []),
    tr("Sources"),
    ...lab.sources.map((s) => `${s.label}${s.href ? ` — ${s.href}` : ""}`),
    tr(
      "The model helps explain a process. Use the linked sources when you need measurements from a particular place.",
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
}
